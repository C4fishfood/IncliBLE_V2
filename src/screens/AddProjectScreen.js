import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity, Alert } from 'react-native';
import { loadProjects, saveProjects } from '../utils/storage'; 

const AddProjectScreen = ({ navigation }) => {
  const [projectName, setProjectName] = useState('');
  const [projectNumber, setProjectNumber] = useState('');

  const handleSave = async () => {
    if (!projectName.trim() || !projectNumber.trim()) {
      Alert.alert('Error', 'Please fill out all fields.');
      return;
    }

    const currentProjects = await loadProjects();
    const newProject = {
      id: Date.now().toString(),
      name: projectName,
      number: projectNumber,
      surveys: [],
    };
    const updatedProjects = [...currentProjects, newProject];

    // This is the log that wasn't appearing
    console.log('SAVING UPDATED PROJECTS:', updatedProjects);

    await saveProjects(updatedProjects);
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={100} // Adjust this value if needed
    >
    
      <SafeAreaView style={styles.container}>
        <View style={styles.formContainer}>
         <Text style={styles.title}>Create a New Project</Text>
        
          <Text style={styles.label}>Project Name</Text>
          <TextInput
           style={styles.input}
            placeholder="e.g., Downtown Tower Foundation"
            value={projectName}
            onChangeText={setProjectName}
          />
        
          <Text style={styles.label}>Project Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., P-2025-042"
            value={projectNumber}
            onChangeText={setProjectNumber}
          />
        </View>

        <View style={styles.buttonContainer}>
          {/* Make sure this line is exactly as written below */}
          <TouchableOpacity style={styles.button} onPress={handleSave}>
           <Text style={styles.buttonText}>Save Project</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f4f7',
  },
  formContainer: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 30,
    textAlign: 'center',
    color: '#003366',
  },
  label: {
    fontSize: 16,
    marginBottom: 5,
    color: '#333',
  },
  input: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  buttonContainer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    backgroundColor: '#f8f8f8',
  },
  button: {
    backgroundColor: '#28a745',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default AddProjectScreen;