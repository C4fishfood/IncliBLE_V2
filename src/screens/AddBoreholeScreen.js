import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TextInput, KeyboardAvoidingView, Platform, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { loadProjects, saveProjects } from '../utils/storage';

const AddBoreholeScreen = ({ route, navigation }) => {
  const { projectId } = route.params;

  const [boreholeId, setBoreholeId] = useState('');
  const [totalDepth, setTotalDepth] = useState('');
  const [coordinates, setCoordinates] = useState('');
  const [elevation, setElevation] = useState('');
  const [aAxisBearing, setAAxisBearing] = useState('');

  const handleSave = async () => {
    // 1. Validate required fields are not empty
    if (!boreholeId.trim() || !totalDepth.trim()) {
      Alert.alert('Error', 'Borehole ID and Total Depth are required.');
      return;
    }

    // --- NEW VALIDATION ADDED HERE ---
    // 2. Validate that 'totalDepth' is a number
    if (isNaN(parseFloat(totalDepth))) {
      Alert.alert('Invalid Input', 'Total Depth must be a valid number.');
      return; // Stop the function if it's not a number
    }

    const allProjects = await loadProjects();
    const projectIndex = allProjects.findIndex(p => p.id === projectId);

    if (projectIndex === -1) {
      Alert.alert('Error', 'Could not find the project to save to.');
      return;
    }

    const newBorehole = {
      id: boreholeId,
      depth: parseFloat(totalDepth), // This will now safely convert
      date: new Date().toISOString().split('T')[0],
      coordinates: coordinates,
      elevation: parseFloat(elevation) || null,
      aAxisBearing: parseFloat(aAxisBearing) || null,
    };

    const targetProject = allProjects[projectIndex];
    targetProject.surveys.push(newBorehole);

    await saveProjects(allProjects);
    navigation.goBack();
  };

  return (
   <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
          keyboardVerticalOffset={100} // Adjust this value if needed
        >
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.formContainer}>
          <Text style={styles.title}>Add New Borehole</Text>

          <Text style={styles.label}>Borehole ID *</Text>
          <TextInput style={styles.input} placeholder="e.g., BH-01" value={boreholeId} onChangeText={setBoreholeId} />
          
          <Text style={styles.label}>Total Depth (m) *</Text>
          <TextInput style={styles.input} placeholder="e.g., 15.5" value={totalDepth} onChangeText={setTotalDepth} keyboardType="numeric" />

          <Text style={styles.label}>Coordinates (Optional)</Text>
          <TextInput style={styles.input} placeholder="e.g., 43.5321, 172.6362" value={coordinates} onChangeText={setCoordinates} />

          <Text style={styles.label}>Elevation (Optional)</Text>
          <TextInput style={styles.input} placeholder="e.g., 50" value={elevation} onChangeText={setElevation} keyboardType="numeric" />

          <Text style={styles.label}>"A Axis" Bearing (Optional)</Text>
          <TextInput style={styles.input} placeholder="e.g., 135" value={aAxisBearing} onChangeText={setAAxisBearing} keyboardType="numeric" />
        </View>
      </ScrollView>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={handleSave}>
          <Text style={styles.buttonText}>Save Borehole</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  </KeyboardAvoidingView>
  );
};

// Styles remain the same
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f7' },
  formContainer: { padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 30, textAlign: 'center', color: '#003366' },
  label: { fontSize: 16, marginBottom: 5, color: '#333' },
  input: { backgroundColor: '#ffffff', paddingHorizontal: 15, paddingVertical: 12, borderRadius: 8, fontSize: 16, marginBottom: 20, borderWidth: 1, borderColor: '#ddd' },
  buttonContainer: { padding: 20, borderTopWidth: 1, borderTopColor: '#ddd', backgroundColor: '#f8f8f8' },
  button: { backgroundColor: '#28a745', paddingVertical: 15, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontSize: 18, fontWeight: 'bold' },
});

export default AddBoreholeScreen;