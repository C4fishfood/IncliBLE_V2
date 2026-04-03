import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BLEProvider } from './src/context/BLEContext';

// Import all of your screens
import HomeScreen from './src/screens/HomeScreen';
import BluetoothScreen from './src/screens/BluetoothScreen';
import ProjectListScreen from './src/screens/ProjectListScreen';
import ProjectDetailScreen from './src/screens/ProjectDetailScreen';
import AddProjectScreen from './src/screens/AddProjectScreen';
import SurveyListScreen from './src/screens/SurveyListScreen';
import SurveyScreen from './src/screens/SurveyScreen';
import SurveyDetailScreen from './src/screens/SurveyDetailScreen';
import EditCalibrationScreen from './src/screens/EditCalibrationScreen';
import CalculateFactorsScreen from './src/screens/CalculateFactorsScreen';
import AddBoreholeScreen from './src/screens/AddBoreholeScreen'; 

const Stack = createNativeStackNavigator();

function App() {
  return (
    <BLEProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Home">
          <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Main Menu' }} />
          <Stack.Screen name="Bluetooth" component={BluetoothScreen} options={{ title: 'Bluetooth Inclinometer' }} />
          <Stack.Screen name="ProjectList" component={ProjectListScreen} options={{ title: 'Project List' }} />
          <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} options={{ title: 'Borehole List' }} />
          <Stack.Screen name="AddProject" component={AddProjectScreen} options={{ title: 'Add New Project' }} />
          <Stack.Screen name="SurveyList" component={SurveyListScreen} options={{ title: 'Survey Sessions' }} />
          <Stack.Screen name="Survey" component={SurveyScreen} options={{ title: 'Conduct Survey' }} />
          <Stack.Screen name="EditCalibration" component={EditCalibrationScreen} options={{ title: 'Calibration' }} />
          <Stack.Screen name="CalculateFactors" component={CalculateFactorsScreen} options={{ title: 'Calculate Factors' }} />
          <Stack.Screen name="SurveyDetail" component={SurveyDetailScreen} options={{ title: 'Survey Details & Chart' }} />
          <Stack.Screen name="AddBorehole"  component={AddBoreholeScreen}  options={{ title: 'Add Borehole' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </BLEProvider>
  );
}

export default App;