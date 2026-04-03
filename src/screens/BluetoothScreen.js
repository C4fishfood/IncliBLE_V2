import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, FlatList } from 'react-native';
import { useBLE } from '../context/BLEContext';

const BluetoothScreen = () => {
  const { scanForDevices, connectToDevice, disconnectDevice, allDevices, connectedDevice, status } = useBLE();

  const renderDeviceItem = ({ item }) => (
    <TouchableOpacity style={styles.deviceItem} onPress={() => connectToDevice(item)}>
      <Text style={styles.deviceName}>{item.name || 'Unnamed Device'}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.statusContainer}>
        <Text style={styles.statusText}>Status: {status}</Text>
        {connectedDevice && <Text>Connected to: {connectedDevice.name}</Text>}
      </View>
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={scanForDevices}>
          <Text style={styles.buttonText}>Scan for Devices</Text>
        </TouchableOpacity>
        {connectedDevice && (
           <TouchableOpacity style={[styles.button, styles.disconnectButton]} onPress={disconnectDevice}>
             <Text style={styles.buttonText}>Disconnect</Text>
           </TouchableOpacity>
        )}
      </View>
      <FlatList
        data={allDevices}
        renderItem={renderDeviceItem}
        keyExtractor={item => item.id}
        ListHeaderComponent={<Text style={styles.listHeader}>Discovered Devices</Text>}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f7' },
  statusContainer: { padding: 15, backgroundColor: '#ffffff', borderBottomWidth: 1, borderColor: '#ddd' },
  statusText: { fontSize: 16, fontWeight: '500', marginBottom: 5 },
  buttonContainer: { padding: 15, flexDirection: 'row', justifyContent: 'space-around' },
  button: { backgroundColor: '#003366', paddingVertical: 15, paddingHorizontal: 20, borderRadius: 8, alignItems: 'center', flex: 1, marginHorizontal: 5 },
  disconnectButton: { backgroundColor: '#c00' },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  listHeader: { fontSize: 18, fontWeight: 'bold', color: '#333', paddingHorizontal: 15, marginTop: 10, marginBottom: 5 },
  deviceItem: { backgroundColor: '#ffffff', padding: 15, marginVertical: 5, marginHorizontal: 15, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 2 },
  deviceName: { fontSize: 16, fontWeight: 'bold' },
});

export default BluetoothScreen;