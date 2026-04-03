import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity } from 'react-native';
import { LineChart } from "react-native-gifted-charts";
import { useIsFocused } from '@react-navigation/native';
import { loadProjects } from '../utils/storage';

const SurveyDetailScreen = ({ route, navigation }) => {
  const { project: initialProject, borehole: initialBorehole } = route.params;
  const isFocused = useIsFocused();

  const [borehole, setBorehole] = useState(initialBorehole);
  const [allSessions, setAllSessions] = useState(initialBorehole.surveySessions || []);
  const [baselineSessionId, setBaselineSessionId] = useState(allSessions[0]?.sessionId || null);
  const [selectedSessionIds, setSelectedSessionIds] = useState({});
  const [chartData, setChartData] = useState([]);
  const [activeAxis, setActiveAxis] = useState('B');

  // --- THIS IS THE FIX ---
  // Add a useEffect to reload fresh data whenever the screen is focused
  useEffect(() => {
    if (isFocused) {
      const refreshData = async () => {
        const allProjects = await loadProjects();
        const project = allProjects.find(p => p.id === initialProject.id);
        if (project) {
          const currentBorehole = project.surveys.find(b => b.id === initialBorehole.id);
          if (currentBorehole) {
            setBorehole(currentBorehole);
            setAllSessions(currentBorehole.surveySessions || []);
            // Set default baseline if not already set or if it disappeared
            if (!baselineSessionId || !currentBorehole.surveySessions.find(s => s.sessionId === baselineSessionId)) {
              setBaselineSessionId(currentBorehole.surveySessions?.[0]?.sessionId || null);
            }
          }
        }
      };
      refreshData();
    }
  }, [isFocused, initialProject.id, initialBorehole.id]);

  useEffect(() => {
    if (!baselineSessionId) {
      setChartData([]);
      return;
    }

    const baselineSession = allSessions.find(s => s.sessionId === baselineSessionId);
    if (!baselineSession || !baselineSession.readings) {
      setChartData([]);
      return;
    }

    const newChartData = [];
    const comparisonSessions = allSessions.filter(s => selectedSessionIds[s.sessionId] && s.sessionId !== baselineSessionId);

    const allDepths = new Set();
    baselineSession.readings.forEach(r => allDepths.add(r.depth));
    comparisonSessions.forEach(s => s.readings.forEach(r => allDepths.add(r.depth)));
    const sortedDepths = Array.from(allDepths).sort((a, b) => b - a);

    newChartData.push({
        dataPoints: sortedDepths.map(depth => ({ value: 0, label: String(depth) })),
        color: 'black',
        label: 'Baseline'
    });

    comparisonSessions.forEach((session, index) => {
        const color = ['#17a2b8', '#dc3545', '#ffc107'][index % 3];
        
        const dataPoints = sortedDepths.map(depth => {
            const compReading = session.readings.find(r => r.depth === depth);
            const baseReading = baselineSession.readings.find(br => br.depth === depth);
            
            if (!compReading || !baseReading) return { value: 0, label: String(depth) };

            const axisKey = `cum_dev_${activeAxis.toLowerCase()}`;
            const change = (compReading[axisKey] || 0) - (baseReading[axisKey] || 0);
            return { value: change, label: String(depth) };
        });

        newChartData.push({
            dataPoints: dataPoints,
            color: color,
            label: `vs ${session.date}`
        });
    });

    setChartData(newChartData);

  }, [baselineSessionId, selectedSessionIds, allSessions, activeAxis]);

  const toggleSessionSelection = (sessionId) => {
    setSelectedSessionIds(prev => ({
      ...prev,
      [sessionId]: !prev[sessionId],
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.panel}>
            <Text style={styles.panelTitle}>Survey Comparison</Text>
            <Text style={styles.instructions}>Select a baseline survey, then check the box next to other surveys to compare.</Text>
            {allSessions.map(session => (
                <View key={session.sessionId} style={styles.sessionRow}>
                    <TouchableOpacity onPress={() => setBaselineSessionId(session.sessionId)} style={styles.radioContainer}>
                        <View style={styles.radioOuter}>
                            {baselineSessionId === session.sessionId && <View style={styles.radioInner} />}
                        </View>
                        <Text style={styles.sessionDate}>Baseline: {session.date}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => toggleSessionSelection(session.sessionId)} style={styles.checkboxContainer} disabled={baselineSessionId === session.sessionId}>
                        <View style={[styles.checkbox, selectedSessionIds[session.sessionId] && baselineSessionId !== session.sessionId && styles.checkboxChecked]}>
                           {selectedSessionIds[session.sessionId] && baselineSessionId !== session.sessionId && <Text style={styles.checkboxCheck}>✓</Text>}
                        </View>
                        <Text style={styles.sessionDate}>Compare</Text>
                    </TouchableOpacity>
                </View>
            ))}
        </View>

        <View style={styles.panel}>
            <Text style={styles.panelTitle}>Change in {activeAxis}-Axis Deviation vs. Depth</Text>
            
            <View style={styles.axisToggleContainer}>
                <TouchableOpacity onPress={() => setActiveAxis('A')} style={[styles.toggleButton, activeAxis === 'A' && styles.toggleActive]}>
                    <Text style={[styles.toggleText, activeAxis === 'A' && styles.toggleActiveText]}>A-Axis</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setActiveAxis('B')} style={[styles.toggleButton, activeAxis === 'B' && styles.toggleActive]}>
                    <Text style={[styles.toggleText, activeAxis === 'B' && styles.toggleActiveText]}>B-Axis</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setActiveAxis('C')} style={[styles.toggleButton, activeAxis === 'C' && styles.toggleActive]}>
                    <Text style={[styles.toggleText, activeAxis === 'C' && styles.toggleActiveText]}>C-Axis</Text>
                </TouchableOpacity>
            </View>

            {chartData.length > 1 ? (
                <LineChart
                    data={chartData[0].dataPoints}
                    data2={chartData[1]?.dataPoints}
                    data3={chartData[2]?.dataPoints}
                    data4={chartData[3]?.dataPoints}
                    height={250}
                    // --- LABELS ADDED ---
                    xAxisLabel="Depth (m)"
                    yAxisLabel="Change (mm)"
                    xAxisSuffix="m"
                    yAxisSuffix="mm"
                    xAxisLabelTextStyle={{ fontSize: 10, color: 'gray' }}
                    yAxisLabelTextStyle={{ fontSize: 10, color: 'gray' }}
                    // --- END LABELS ---
                    isAnimated
                    noOfSections={5}
                    // This logic helps set the Y-axis range automatically
                    stepValue={1}
                    maxValue={Math.max(1, ...chartData.flatMap(s => s.dataPoints.map(dp => dp.value)))}
                    minValue={Math.min(-1, ...chartData.flatMap(s => s.dataPoints.map(dp => dp.value)))}
                />
            ) : <Text style={styles.instructions}>Select a baseline and at least one survey to compare.</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f0f4f7' },
    panel: { backgroundColor: '#ffffff', borderRadius: 8, margin: 15, padding: 15, elevation: 2 },
    panelTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
    instructions: { fontSize: 14, color: '#666', marginBottom: 20 },
    sessionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
    radioContainer: { flexDirection: 'row', alignItems: 'center' },
    radioOuter: { height: 20, width: 20, borderRadius: 10, borderWidth: 2, borderColor: '#007bff', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    radioInner: { height: 10, width: 10, borderRadius: 5, backgroundColor: '#007bff' },
    checkboxContainer: { flexDirection: 'row', alignItems: 'center' },
    checkbox: { height: 20, width: 20, borderWidth: 2, borderColor: '#555', marginRight: 10, alignItems: 'center', justifyContent: 'center' },
    checkboxChecked: { backgroundColor: '#17a2b8', borderColor: '#17a2b8' },
    checkboxCheck: { color: 'white', fontWeight: 'bold' },
    sessionDate: { fontSize: 16 },
    axisToggleContainer: { flexDirection: 'row', marginBottom: 20, justifyContent: 'center' },
    toggleButton: { flex: 1, padding: 10, marginHorizontal: 5, borderRadius: 5, borderWidth: 1, borderColor: '#007bff', alignItems: 'center' },
    toggleActive: { backgroundColor: '#007bff' },
    toggleText: { color: '#007bff', fontWeight: '500' },
    toggleActiveText: { color: '#ffffff' },
});

export default SurveyDetailScreen;