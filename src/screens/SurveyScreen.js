import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useBLE } from '../context/BLEContext';
import { loadProjects, saveProjects } from '../utils/storage';

const SurveyScreen = ({ route, navigation }) => {
  const { project, borehole, session } = route.params;
  const { liveData, status, isStable } = useBLE();

  const [depth, setDepth] = useState(String(borehole.depth));
  const [surveyType, setSurveyType] = useState('A0');

  // --- HELPER: Convert Degrees to Engineering Units ---
  // Formula: 25000 * sin(angle) -> Rounded to Integer
  const toEU = (degrees) => {
    if (degrees === null || degrees === undefined) return null;
    const radians = degrees * (Math.PI / 180);
    return Math.round(25000 * Math.sin(radians));
  };

  // --- HELPER: Statistical Functions ---
  const calculateMean = (arr) => {
    if (arr.length === 0) return 0;
    const sum = arr.reduce((a, b) => a + b, 0);
    return sum / arr.length;
  };

  const calculateStdDev = (arr) => {
    if (arr.length < 2) return 0;
    const mean = calculateMean(arr);
    const variance = arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (arr.length - 1);
    return Math.sqrt(variance);
  };

  const startA180Survey = () => {
    setSurveyType('A180');
    setDepth(String(borehole.depth));
  };

  const handleRecordReading = async () => {
    const currentDepth = parseFloat(depth);
    if (isNaN(currentDepth)) {
      Alert.alert('Invalid Depth', 'Please enter a valid number for the depth.');
      return;
    }

    const allProjects = await loadProjects();
    const projectIndex = allProjects.findIndex(p => p.id === project.id);
    if (projectIndex === -1) return;

    const boreholeIndex = allProjects[projectIndex].surveys.findIndex(b => b.id === borehole.id);
    if (boreholeIndex === -1) return;

    const sessionIndex = allProjects[projectIndex].surveys[boreholeIndex].surveySessions.findIndex(s => s.sessionId === session.sessionId);
    if (sessionIndex === -1) return;

    const currentSession = allProjects[projectIndex].surveys[boreholeIndex].surveySessions[sessionIndex];
    let readingForDepth = currentSession.readings.find(r => r.depth === currentDepth);

    if (!readingForDepth) {
      readingForDepth = { 
        depth: currentDepth,
        a0: null, b0: null, c0: null, temp0: null,
        a180: null, b180: null, c180: null, temp180: null
      };
      currentSession.readings.push(readingForDepth);
    }

    // --- CONVERSION LOGIC ---
    // Save as Engineering Units (Integers)
    const euA = toEU(liveData.a);
    const euB = toEU(liveData.b);
    const euC = toEU(liveData.c);

    if (surveyType === 'A0') {
      readingForDepth.a0 = euA;
      readingForDepth.b0 = euB;
      readingForDepth.c0 = euC;
      readingForDepth.temp0 = liveData.temp;
    } else {
      readingForDepth.a180 = euA;
      readingForDepth.b180 = euB;
      readingForDepth.c180 = euC;
      readingForDepth.temp180 = liveData.temp;
    }
    
    await saveProjects(allProjects);
    console.log(`Reading for depth ${currentDepth}m (${surveyType}) saved. Values: A=${euA}, B=${euB}`);

    const nextDepth = currentDepth - 0.5;

    // --- NAVIGATION LOGIC ---
    if (nextDepth < 0.5 && surveyType === 'A0') {
      Alert.alert(
        'A0 Survey Complete',
        'Please manually lower the probe and start the A180 survey.',
        [{ text: 'Begin A180', onPress: startA180Survey }]
      );
    } else if (nextDepth < 0.5 && surveyType === 'A180') {
        
        // --- SURVEY COMPLETE: STATS CALCULATION ---
        const readings = currentSession.readings;
        const checksumsA = [];
        const checksumsB = [];

        readings.forEach(r => {
            // Only calculate if we have both passes
            if (r.a0 !== null && r.a180 !== null) {
                checksumsA.push(r.a0 + r.a180);
            }
            if (r.b0 !== null && r.b180 !== null) {
                checksumsB.push(r.b0 + r.b180);
            }
        });

        const meanA = calculateMean(checksumsA);
        const stdDevA = calculateStdDev(checksumsA);
        const meanB = calculateMean(checksumsB);
        const stdDevB = calculateStdDev(checksumsB);

        // Save (Calculations implicitly saved via reading updates previously)
        await saveProjects(allProjects);

        const report = 
            `A-Axis Checksum:\nMean: ${meanA.toFixed(1)}\nStdDev: ${stdDevA.toFixed(2)}\n\n` +
            `B-Axis Checksum:\nMean: ${meanB.toFixed(1)}\nStdDev: ${stdDevB.toFixed(2)}`;

        Alert.alert(
            'Survey Complete - QA Report',
            report,
            [{ text: 'OK', onPress: () => navigation.goBack() }]
        );

    } else {
      setDepth(String(nextDepth));
    }
  };
  
  const handleRestartSurvey = () => {
    setSurveyType('A0');
    setDepth(String(borehole.depth));
    Alert.alert('Survey Restarted', 'Depth and type have been reset to start the A0 survey.');
  };

  const toggleSurveyType = () => setSurveyType(prev => (prev === 'A0' ? 'A180' : 'A0'));

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={styles.headerText}>Project: {project.name}</Text>
          <Text style={styles.headerText}>Borehole: {borehole.id}</Text>
        </View>

        <View style={styles.statusPanel}>
          <Text style={styles.statusText}>{status}</Text>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Live Readings (Deg)</Text>
          <View style={styles.liveDataGrid}>
            <View style={styles.liveDataItem}>
              <Text style={styles.liveDataLabel}>A-Axis</Text>
              <Text style={styles.liveDataValue}>{liveData.a.toFixed(4)}</Text>
            </View>
            <View style={styles.liveDataItem}>
              <Text style={styles.liveDataLabel}>B-Axis</Text>
              <Text style={styles.liveDataValue}>{liveData.b.toFixed(4)}</Text>
            </View>
            <View style={styles.liveDataItem}>
              <Text style={styles.liveDataLabel}>C-Axis</Text>
              <Text style={styles.liveDataValue}>{liveData.c.toFixed(4)}</Text>
            </View>
          </View>
          <View style={{marginTop: 10, alignItems: 'center'}}>
             <Text style={{fontSize: 12, color: '#888'}}>
               Saving as EU: A={toEU(liveData.a)}  B={toEU(liveData.b)}
             </Text>
          </View>
        </View>

        <View style={styles.panel}>
            <Text style={styles.panelTitle}>Status</Text>
            <View style={styles.statusGrid}>
                <View style={styles.statusItem}>
                    <Text style={styles.statusLabel}>Stability</Text>
                    <Text style={[styles.statusValue, isStable ? styles.stable : styles.unstable]}>
                        {isStable ? 'Stable' : 'Unstable'}
                    </Text>
                </View>
                <View style={styles.statusItem}>
                    <Text style={styles.statusLabel}>Survey Type</Text>
                    <TouchableOpacity onPress={toggleSurveyType}>
                        <Text style={[styles.statusValue, styles.surveyTypeButton]}>{surveyType}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>

        <View style={styles.panel}>
            <Text style={styles.panelTitle}>Controls</Text>
            <Text style={styles.label}>Current Depth (m)</Text>
            <TextInput 
              style={styles.input} 
              placeholder="Enter depth" 
              value={depth} 
              onChangeText={setDepth} 
              keyboardType="numeric" 
            />
            <TouchableOpacity style={[styles.button, !isStable && styles.buttonDisabled]} onPress={handleRecordReading} disabled={!isStable}>
              <Text style={styles.buttonText}>{isStable ? 'Record Reading' : 'Waiting for Stable Reading'}</Text>
            </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.button, styles.restartButton]} onPress={handleRestartSurvey}>
          <Text style={styles.buttonText}>Restart Survey</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f7' },
  header: { padding: 15, backgroundColor: '#003366' },
  headerText: { color: '#ffffff', fontSize: 16, fontWeight: '500' },
  statusPanel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, backgroundColor: '#fffbe6' },
  statusText: { fontSize: 14, color: '#8a6d3b' },
  panel: { backgroundColor: '#ffffff', borderRadius: 8, margin: 15, padding: 15, elevation: 3 },
  panelTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  liveDataGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  liveDataItem: { alignItems: 'center' },
  liveDataLabel: { fontSize: 14, color: '#666' },
  liveDataValue: { fontSize: 22, fontWeight: '600', color: '#003366', marginTop: 5 },
  statusGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  statusItem: { alignItems: 'center' },
  statusLabel: { fontSize: 14, color: '#666' },
  statusValue: { fontSize: 20, fontWeight: 'bold', marginTop: 5 },
  stable: { color: '#28a745' },
  unstable: { color: '#dc3545' },
  surveyTypeButton: { color: '#007bff', textDecorationLine: 'underline' },
  label: { fontSize: 16, color: '#333', marginBottom: 5 },
  input: { backgroundColor: '#f0f4f7', paddingHorizontal: 15, paddingVertical: 12, borderRadius: 8, fontSize: 16, borderWidth: 1, borderColor: '#ddd', marginBottom: 15 },
  button: { backgroundColor: '#007bff', paddingVertical: 15, borderRadius: 8, alignItems: 'center' },
  buttonDisabled: { backgroundColor: '#a9a9a9' },
  buttonText: { color: '#ffffff', fontSize: 18, fontWeight: 'bold' },
  footer: { padding: 15, borderTopWidth: 1, borderTopColor: '#ddd' },
  restartButton: { backgroundColor: '#6c757d' },
});

export default SurveyScreen;