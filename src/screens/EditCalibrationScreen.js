import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TextInput, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useBLE } from '../context/BLEContext';
import { saveCalibration, loadCalibration } from '../utils/storage';
import { useIsFocused } from '@react-navigation/native';

// Helper component for rendering an editable input row
const InputRow = ({ label, value, setter }) => (
    <View style={styles.inputRow}>
        <Text style={styles.inputLabel}>{label}</Text>
        <TextInput
            style={styles.input}
            value={String(value)}
            onChangeText={setter}
            keyboardType="numbers-and-punctuation"
            returnKeyType="done"
        />
    </View>
);

const EditCalibrationScreen = ({ route, navigation }) => {
    const { status, reloadCalibration, liveData } = useBLE();
    const isFocused = useIsFocused();

    // Individual states for each editable parameter
    const [offsetA, setOffsetA] = useState('0');
    const [scaleA, setScaleA] = useState('1');
    const [thetaA, setThetaA] = useState('0');
    const [offsetB, setOffsetB] = useState('0');
    const [scaleB, setScaleB] = useState('1');
    const [thetaB, setThetaB] = useState('0');
    const [offsetC, setOffsetC] = useState('0');
    const [scaleC, setScaleC] = useState('1');
    const [thetaC, setThetaC] = useState('0');

    const [hasProcessedNewFactors, setHasProcessedNewFactors] = useState(false);

    // **THIS IS THE FIX**
    // This useEffect adds the "Done" button to the header.
    // It now uses navigation.popToTop() to always return to the home screen.
    useEffect(() => {
        navigation.setOptions({
          headerRight: () => (
            <TouchableOpacity onPress={() => navigation.popToTop()} style={{ paddingHorizontal: 10 }}>
              <Text style={styles.headerButtonText}>Done</Text>
            </TouchableOpacity>
          ),
        });
      }, [navigation]);


    const populateFields = (cal) => {
        if (!cal) return;
        setOffsetA(String(cal.offsetA || '0'));
        setScaleA(String(cal.scaleA || '1'));
        setThetaA(String(cal.thetaA || '0'));
        setOffsetB(String(cal.offsetB || '0'));
        setScaleB(String(cal.scaleB || '1'));
        setThetaB(String(cal.thetaB || '0'));
        setOffsetC(String(cal.offsetC || '0'));
        setScaleC(String(cal.scaleC || '1'));
        setThetaC(String(cal.thetaC || '0'));
    };
    
    useEffect(() => {
        if (isFocused) {
            if (route.params?.newFactors) {
                populateFields(route.params.newFactors);
                Alert.alert("New Factors Received", "Review the new values below. Press 'Save Calibration' to apply them.");
                navigation.setParams({ newFactors: null }); 
                setHasProcessedNewFactors(true);
            } 
            else if (!hasProcessedNewFactors) {
                const fetchCalibration = async () => {
                    const savedCal = await loadCalibration();
                    populateFields(savedCal);
                };
                fetchCalibration();
            }
        } else {
            setHasProcessedNewFactors(false);
        }
    }, [isFocused, route.params?.newFactors]);

    const handleSave = async () => {
        const calibrationToSave = {
            offsetA: parseFloat(offsetA), scaleA: parseFloat(scaleA), thetaA: parseFloat(thetaA),
            offsetB: parseFloat(offsetB), scaleB: parseFloat(scaleB), thetaB: parseFloat(thetaB),
            offsetC: parseFloat(offsetC), scaleC: parseFloat(scaleC), thetaC: parseFloat(thetaC),
        };
        await saveCalibration(calibrationToSave);
        await reloadCalibration();
        Alert.alert('Success', 'Calibration data has been saved.');
    };

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container} keyboardVerticalOffset={90}>
            <SafeAreaView style={styles.container}>
                <ScrollView>
                    <View style={styles.panel}>
                        <TouchableOpacity style={styles.calcNavButton} onPress={() => navigation.navigate('CalculateFactors')}>
                            <Text style={styles.buttonText}>Launch Calibration Calculator →</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.panel}>
                        <Text style={styles.panelTitle}>Live Corrected Data</Text>
                        <Text style={styles.dataLabel}>A-Angle: <Text style={styles.dataValue}>{liveData.a?.toFixed(4)}</Text></Text>
                        <Text style={styles.dataLabel}>B-Angle: <Text style={styles.dataValue}>{liveData.b?.toFixed(4)}</Text></Text>
                        <Text style={styles.dataLabel}>C-Angle: <Text style={styles.dataValue}>{liveData.c?.toFixed(4)}</Text></Text>
                    </View>

                    <View style={styles.panel}>
                        <Text style={styles.panelTitle}>Calibration Parameters</Text>
                        <Text style={styles.subTitle}>Probe A-Axis (Sensor Y)</Text>
                        <InputRow label="Offset A:" value={offsetA} setter={setOffsetA} />
                        <InputRow label="Scale A:" value={scaleA} setter={setScaleA} />
                        <InputRow label="Theta A (rad):" value={thetaA} setter={setThetaA} />

                        <Text style={styles.subTitle}>Probe B-Axis (Sensor Z)</Text>
                        <InputRow label="Offset B:" value={offsetB} setter={setOffsetB} />
                        <InputRow label="Scale B:" value={scaleB} setter={setScaleB} />
                        <InputRow label="Theta B (rad):" value={thetaB} setter={setThetaB} />
                        
                        <Text style={styles.subTitle}>Probe C-Axis (Sensor X)</Text>
                        <InputRow label="Offset C:" value={offsetC} setter={setOffsetC} />
                        <InputRow label="Scale C:" value={scaleC} setter={setScaleC} />
                        <InputRow label="Theta C (rad):" value={thetaC} setter={setThetaC} />
                    </View>
                </ScrollView>
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                        <Text style={styles.buttonText}>Save Calibration</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f0f4f7' },
    panel: { backgroundColor: '#ffffff', borderRadius: 8, margin: 15, padding: 15 },
    panelTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
    subTitle: { fontSize: 16, fontWeight: '500', marginTop: 15, marginBottom: 10, color: '#003366', borderTopWidth: 1, paddingTop: 10, borderColor: '#eee' },
    dataLabel: { fontSize: 14, marginVertical: 2 },
    dataValue: { fontWeight: 'bold' },
    inputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    inputLabel: { flex: 1, fontSize: 14, color: '#333' },
    input: { flex: 2, backgroundColor: '#f9f9f9', padding: 10, borderRadius: 5, fontSize: 14, borderWidth: 1, borderColor: '#ddd' },
    footer: { padding: 15, borderTopWidth: 1, borderTopColor: '#ddd' },
    saveButton: { backgroundColor: '#28a745', padding: 15, borderRadius: 8, alignItems: 'center' },
    buttonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
    calcNavButton: { backgroundColor: '#17a2b8', padding: 15, borderRadius: 8, alignItems: 'center' },
    headerButtonText: { color: '#007AFF', fontSize: 17 }, // Style for the "Done" button
});

export default EditCalibrationScreen;