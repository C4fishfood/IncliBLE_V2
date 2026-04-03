import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
    KeyboardAvoidingView,
    Platform
} from 'react-native';

// Helper component for the input fields
const PositionInput = ({ label, values, setValues }) => (
    <View style={styles.positionContainer}>
        <Text style={styles.positionLabel}>{label}</Text>
        <View style={styles.inputRow}>
            <TextInput
                style={styles.input}
                placeholder="X"
                value={values.x}
                onChangeText={(text) => setValues({ ...values, x: text })}
                keyboardType="numbers-and-punctuation"
                returnKeyType="done"
            />
            <TextInput
                style={styles.input}
                placeholder="Y"
                value={values.y}
                onChangeText={(text) => setValues({ ...values, y: text })}
                keyboardType="numbers-and-punctuation"
                returnKeyType="done"
            />
            <TextInput
                style={styles.input}
                placeholder="Z"
                value={values.z}
                onChangeText={(text) => setValues({ ...values, z: text })}
                keyboardType="numbers-and-punctuation"
                returnKeyType="done"
            />
        </View>
    </View>
);

const CalculateFactorsScreen = ({ navigation }) => {
    const SENSITIVITY = 12000.0;

    // Stored data for convenience
    const [posX, setPosX] = useState({ x: '11776', y: '208', z: '37' });
    const [negX, setNegX] = useState({ x: '-12077', y: '-12', z: '-483' });
    const [posY, setPosY] = useState({ x: '-250', y: '11990', z: '-9' });
    const [negY, setNegY] = useState({ x: '-30', y: '-11852', z: '-440' });
    const [posZ, setPosZ] = useState({ x: '-395', y: '-132', z: '11728' });
    const [negZ, setNegZ] = useState({ x: '100', y: '275', z: '-12130' });
    const [vertical, setVertical] = useState({ x: '11770', y: '185', z: '46' });

    const handleCalculate = () => {
        try {
            const pX = { x: parseFloat(posX.x), y: parseFloat(posX.y), z: parseFloat(posX.z) };
            const nX = { x: parseFloat(negX.x), y: parseFloat(negX.y), z: parseFloat(negX.z) };
            const pY = { x: parseFloat(posY.x), y: parseFloat(posY.y), z: parseFloat(posY.z) };
            const nY = { x: parseFloat(negY.x), y: parseFloat(negY.y), z: parseFloat(negY.z) };
            const pZ = { x: parseFloat(posZ.x), y: parseFloat(posZ.y), z: parseFloat(posZ.z) };
            const nZ = { x: parseFloat(negZ.x), y: parseFloat(negZ.y), z: parseFloat(negZ.z) };
            const v = { x: parseFloat(vertical.x), y: parseFloat(vertical.y), z: parseFloat(vertical.z) };

            // Step 1: Calculate simple offsets for each sensor axis
            const offsetX = (pX.x + nX.x) / 2;
            const offsetY = (pY.y + nY.y) / 2;
            const offsetZ = (pZ.z + nZ.z) / 2;

            // Step 2: Calculate simple scales for each sensor axis
            const scaleX = SENSITIVITY / ((pX.x - nX.x) / 2);
            const scaleY = SENSITIVITY / ((pY.y - nY.y) / 2);
            const scaleZ = SENSITIVITY / ((pZ.z - nZ.z) / 2);

            // Step 3: Apply this simple correction to the "perfectly vertical" measurement
            const correctedVerticalY = (v.y - offsetY) * scaleY;
            const correctedVerticalZ = (v.z - offsetZ) * scaleZ;

            // Step 4: Convert the remaining error to tilt angles (thetas).
            const thetaA_rad = -Math.asin(correctedVerticalY / SENSITIVITY);
            const thetaB_rad = -Math.asin(correctedVerticalZ / SENSITIVITY);

            // Package for navigation. Note the axis mapping.
            const newFactors = {
                offsetA: offsetY, scaleA: scaleY, thetaA: thetaA_rad,
                offsetB: offsetZ, scaleB: scaleZ, thetaB: thetaB_rad,
                offsetC: offsetX, scaleC: scaleX, thetaC: 0, // ThetaC defaults to 0
            };

            navigation.navigate('EditCalibration', { newFactors });

        } catch (e) {
            Alert.alert("Calculation Error", e.message || "Please check input values.");
        }
    };

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container} keyboardVerticalOffset={60}>
            <SafeAreaView style={styles.container}>
                <ScrollView>
                    <View style={styles.panel}>
                        <Text style={styles.panelTitle}>Direct Physical Calibration</Text>
                        <PositionInput label="Probe Vertical (C-Axis/X-Axis Down)" values={vertical} setValues={setVertical} />
                        <Text style={styles.subTitle}>6-Point Tumble Data</Text>
                        <PositionInput label="+X Up" values={posX} setValues={setPosX} />
                        <PositionInput label="-X Up" values={negX} setValues={setNegX} />
                        <PositionInput label="+Y Up" values={posY} setValues={setPosY} />
                        <PositionInput label="-Y Up" values={negY} setValues={setNegY} />
                        <PositionInput label="+Z Up" values={posZ} setValues={setPosZ} />
                        <PositionInput label="-Z Up" values={negZ} setValues={setNegZ} />
                    </View>
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.calcButton} onPress={handleCalculate}>
                            <Text style={styles.buttonText}>Calculate & Return</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </KeyboardAvoidingView>
    );
};

// --- THIS IS THE MISSING PIECE ---
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f0f4f7' },
    panel: { backgroundColor: '#ffffff', borderRadius: 8, margin: 15, padding: 15, elevation: 2 },
    panelTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
    subTitle: { fontSize: 16, fontWeight: 'bold', marginTop: 20, marginBottom: 10, color: '#003366', borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 15 },
    positionContainer: { marginBottom: 15 },
    positionLabel: { fontSize: 16, fontWeight: '500', marginBottom: 5 },
    inputRow: { flexDirection: 'row', justifyContent: 'space-between' },
    input: { flex: 1, backgroundColor: '#f9f9f9', padding: 10, borderRadius: 5, fontSize: 14, borderWidth: 1, borderColor: '#ddd', marginRight: 10, textAlign: 'center' },
    footer: { padding: 15 },
    calcButton: { backgroundColor: '#17a2b8', padding: 15, borderRadius: 8, alignItems: 'center' },
    buttonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
});

export default CalculateFactorsScreen;