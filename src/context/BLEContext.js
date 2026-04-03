import React, { createContext, useContext, useState, useMemo, useRef } from 'react';
import { BleManager } from 'react-native-ble-plx';
import { Buffer } from 'buffer';
import { processInclinometerData } from '../utils/dataProcessor';
import { PermissionsAndroid, Platform, Alert } from 'react-native';
import { loadCalibration } from '../utils/storage';

const INCLINOMETER_SERVICE_UUID = '6E400001-B5A3-F393-E0A9-E50E24DCCA9E';
const DATA_CHARACTERISTIC_UUID = '6E400003-B5A3-F393-E0A9-E50E24DCCA9E';

const BLEContext = createContext();

const calculateStandardDeviation = (arr) => {
  if (arr.length < 2) return Infinity;
  const mean = arr.reduce((acc, val) => acc + val, 0) / arr.length;
  const variance = arr.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / (arr.length - 1);
  return Math.sqrt(variance);
};

const calculateAverage = (arr) => {
    if (arr.length === 0) return 0;
    return arr.reduce((acc, val) => acc + val, 0) / arr.length;
}

export const BLEProvider = ({ children }) => {
  const manager = useMemo(() => new BleManager(), []);
  const [allDevices, setAllDevices] = useState([]);
  const [connectedDevice, setConnectedDevice] = useState(null);
  const [status, setStatus] = useState('Disconnected');
  const [liveData, setLiveData] = useState({ a: 0, b: 0, c: 0, temp: 0 });
  const [rawLiveData, setRawLiveData] = useState(null);
  const [isStable, setIsStable] = useState(false);
  const [smoothedRawData, setSmoothedRawData] = useState({ a: 0, b: 0, c: 0 });

  const calibrationRef = useRef(null);
  const smaHistoryA = useRef([]);
  const smaHistoryB = useRef([]);
  const smaHistoryC = useRef([]);
  const stabilityHistoryRawA = useRef([]);
  const stabilityHistoryRawB = useRef([]);
  const stabilityHistoryRawC = useRef([]);
  const rawHistoryA = useRef([]);
  const rawHistoryB = useRef([]);
  const rawHistoryC = useRef([]);

  const reloadCalibration = async () => {
    const calData = await loadCalibration();
    calibrationRef.current = calData;
    console.log("Calibration data reloaded into ref.");
  };

  const requestBluetoothPermission = async () => {
    if (Platform.OS === 'ios') return true;
    if (Platform.OS === 'android') {
      if (Platform.Version >= 31) {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        ]);
        return granted['android.permission.BLUETOOTH_CONNECT'] === PermissionsAndroid.RESULTS.GRANTED && granted['android.permission.BLUETOOTH_SCAN'] === PermissionsAndroid.RESULTS.GRANTED;
      }
      const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
    return false;
  };

  const scanForDevices = async () => {
    const hasPermission = await requestBluetoothPermission();
    if (!hasPermission) { setStatus('Permission denied'); return; }
    setStatus('Scanning...');
    setAllDevices([]);
    manager.startDeviceScan(null, null, (error, device) => {
      if (error) { setStatus('Scan Error'); return; }
      if (device) {
        setAllDevices(prev => {
          if (!prev.some(d => d.id === device.id)) return [...prev, device];
          return prev;
        });
      }
    });
    setTimeout(() => {
        manager.stopDeviceScan();
        if(!connectedDevice) setStatus('Scan Finished');
    }, 5000);
  };

  const connectToDevice = (device) => {
    setStatus(`Connecting to ${device.name || 'device'}...`);
    manager.stopDeviceScan();
    device.connect()
      .then(connectedDevice => {
        setConnectedDevice(connectedDevice);
        setStatus(`Connected to ${device.name || 'device'}`);
        setupNotifications(connectedDevice);
      })
      .catch(error => { setStatus('Connection Failed'); });
  };

  const disconnectDevice = () => {
    if (connectedDevice) {
      connectedDevice.cancelConnection();
      setConnectedDevice(null);
      setLiveData({ a: 0, b: 0, c: 0, temp: 0 });
      setRawLiveData(null);
      setIsStable(false);
      rawHistoryA.current = []; rawHistoryB.current = []; rawHistoryC.current = [];
      smaHistoryA.current = []; smaHistoryB.current = []; smaHistoryC.current = [];
      stabilityHistoryRawA.current = []; stabilityHistoryRawB.current = []; stabilityHistoryRawC.current = [];
      setStatus('Disconnected');
    }
  };

  const setupNotifications = async (device) => {
    await reloadCalibration();
    
    if (!calibrationRef.current) {
        Alert.alert( "Calibration Warning", "No calibration file found. Displaying uncorrected angles.", [{ text: "OK" }] );
    }

    device.discoverAllServicesAndCharacteristics()
      .then(deviceWithServices => {
        deviceWithServices.monitorCharacteristicForService(
          INCLINOMETER_SERVICE_UUID,
          DATA_CHARACTERISTIC_UUID,
          (error, characteristic) => {
            if (error) { return; }
            const dataString = Buffer.from(characteristic.value, 'base64').toString('utf8');
            setRawLiveData(dataString);
            
            const processed = processInclinometerData(dataString, calibrationRef.current);

            // --- THIS IS THE FIX: Parse ONCE at the top ---
            const parts = dataString.split(',');
            if (parts[0] === 'D' && parts.length >= 4) {
                const rawY = parseFloat(parts[2]);
                const rawZ = parseFloat(parts[3]);
                const rawX = parseFloat(parts[1]);

                // RAW DATA SMOOTHING (30 samples)
                rawHistoryA.current.push(rawY);
                rawHistoryB.current.push(rawZ);
                rawHistoryC.current.push(rawX);

                if (rawHistoryA.current.length > 30) rawHistoryA.current.shift();
                if (rawHistoryB.current.length > 30) rawHistoryB.current.shift();
                if (rawHistoryC.current.length > 30) rawHistoryC.current.shift();

                setSmoothedRawData({
                    a: calculateAverage(rawHistoryA.current),
                    b: calculateAverage(rawHistoryB.current),
                    c: calculateAverage(rawHistoryC.current),
                });
                
                // STABILITY CHECK on RAW INTEGER values
                const rawThreshold = calibrationRef.current?.rawStabilityThreshold || 50;
                const STABILITY_SAMPLE_SIZE = 50;

                stabilityHistoryRawA.current.push(rawY);
                stabilityHistoryRawB.current.push(rawZ);
                stabilityHistoryRawC.current.push(rawX);

                if (stabilityHistoryRawA.current.length > STABILITY_SAMPLE_SIZE) {
                    stabilityHistoryRawA.current.shift();
                    stabilityHistoryRawB.current.shift();
                    stabilityHistoryRawC.current.shift();
                }

                if (stabilityHistoryRawA.current.length >= STABILITY_SAMPLE_SIZE) {
                    const stdDevA = calculateStandardDeviation(stabilityHistoryRawA.current);
                    const stdDevB = calculateStandardDeviation(stabilityHistoryRawB.current);
                    const stdDevC = calculateStandardDeviation(stabilityHistoryRawC.current);
                    
                    const stable = stdDevA < rawThreshold && stdDevB < rawThreshold && stdDevC < rawThreshold;
                    setIsStable(stable);
                } else {
                    setIsStable(false);
                }
            }

            // PROCESSED DATA SMOOTHING (30 samples for display)
            smaHistoryA.current.push(processed.a);
            smaHistoryB.current.push(processed.b);
            smaHistoryC.current.push(processed.c);

            if (smaHistoryA.current.length > 30) smaHistoryA.current.shift();
            if (smaHistoryB.current.length > 30) smaHistoryB.current.shift();
            if (smaHistoryC.current.length > 30) smaHistoryC.current.shift();
            
            setLiveData({
              a: calculateAverage(smaHistoryA.current),
              b: calculateAverage(smaHistoryB.current),
              c: calculateAverage(smaHistoryC.current),
              temp: processed.temp
            });
          }
        );
      });
  };

  const value = {
    scanForDevices, connectToDevice, disconnectDevice, allDevices,
    connectedDevice, status, liveData, rawLiveData, isStable,
    reloadCalibration,
    smoothedRawData,
  };

  return <BLEContext.Provider value={value}>{children}</BLEContext.Provider>;
};

export const useBLE = () => useContext(BLEContext);