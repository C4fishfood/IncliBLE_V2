import AsyncStorage from '@react-native-async-storage/async-storage';

const PROJECTS_KEY = '@InclinometerApp:projects';
const CALIBRATION_KEY = '@InclinometerApp:calibration'; // <-- New Key

// --- Project Functions ---
export const loadProjects = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(PROJECTS_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.error('Failed to load projects.', e);
    return [];
  }
};

export const saveProjects = async (projects) => {
  try {
    const jsonValue = JSON.stringify(projects);
    await AsyncStorage.setItem(PROJECTS_KEY, jsonValue);
  } catch (e) {
    console.error('Failed to save projects.', e);
  }
};


// --- NEW CALIBRATION FUNCTIONS ---
export const loadCalibration = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(CALIBRATION_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : null; // Return null if no calibration
  } catch (e) {
    console.error('Failed to load calibration.', e);
    return null;
  }
};

export const saveCalibration = async (calibrationData) => {
  try {
    const jsonValue = JSON.stringify(calibrationData);
    await AsyncStorage.setItem(CALIBRATION_KEY, jsonValue);
  } catch (e) {
    console.error('Failed to save calibration.', e);
  }
};