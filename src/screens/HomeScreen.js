import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';

const HomeScreen = ({ navigation }) => {

  const handleScanPress = () => navigation.navigate('Bluetooth');
  const handleNewProjectPress = () => navigation.navigate('ProjectList');
  const handleStartSurveyPress = () => navigation.navigate('ProjectList'); // Navigates to projects to start a survey
  const handleExportDataPress = () => console.log("Export Data button pressed"); // Placeholder
  const handleCalibrationPress = () => navigation.navigate('EditCalibration'); // <-- THIS LINE IS UPDATED

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Inclinometer Logger</Text>
        <Text style={styles.subtitle}>Main Menu</Text>
      </View>
      
      <View style={styles.menuContainer}>
        <TouchableOpacity style={styles.button} onPress={handleScanPress}>
          <Text style={styles.buttonText}>Scan & Connect to Probe</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.button} onPress={handleNewProjectPress}>
          <Text style={styles.buttonText}>Manage Projects</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleStartSurveyPress}>
          <Text style={styles.buttonText}>Start a Survey</Text>
        </TouchableOpacity>



        <TouchableOpacity style={styles.button} onPress={handleCalibrationPress}>
          <Text style={styles.buttonText}>Calibration</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f4f7',
  },
  header: {
    padding: 20,
    paddingTop: 40,
    backgroundColor: '#003366',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 18,
    color: '#d3d3d3',
    marginTop: 5,
  },
  menuContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  button: {
    backgroundColor: '#ffffff',
    paddingVertical: 18,
    paddingHorizontal: 15,
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    fontSize: 18,
    color: '#003366',
    fontWeight: '500',
  }
});

export default HomeScreen;