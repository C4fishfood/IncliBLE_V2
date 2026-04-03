// In dataProcessor.js

import { dataSmoother } from './emaSmoother'; // Import our new smoother

// Default calibration object with the new parameter names
const defaultCalibration = {
  offsetA: 0, scaleA: 1, thetaA: 0,
  offsetB: 0, scaleB: 1, thetaB: 0,
  offsetC: 0, scaleC: 1, thetaC: 0,
};

export const processInclinometerData = (rawDataString, calibrationData) => {
  const cal = calibrationData || defaultCalibration;
  const SENSITIVITY = 12000.0;

  let rawX = 0, rawY = 0, rawZ = 0;
  const parts = rawDataString.split(',');
  if (parts[0] === 'D' && parts.length >= 5) {
    rawX = parseFloat(parts[1]);
    rawY = parseFloat(parts[2]);
    rawZ = parseFloat(parts[3]);
  } else {
    return { a: 0, b: 0, c: 0, rawA: 0, rawB: 0, rawC: 0 };
  }
  
  // --- NEW STEP: Smooth the raw data ---
  // Pass the raw values to our smoother's update method.
  const smoothed = dataSmoother.update(rawX, rawY, rawZ);
  // From here on, use the 'smoothed' values instead of the raw ones.

  // Step 1: Correct for Offset. Note the axis mapping.
  const correctedY = smoothed.y - (cal.offsetA || 0); // Probe A
  const correctedZ = smoothed.z - (cal.offsetB || 0); // Probe B
  const correctedX = smoothed.x - (cal.offsetC || 0); // Probe C

  // Step 2: Correct for Scale
  const scaledY = correctedY * (cal.scaleA || 1);
  const scaledZ = correctedZ * (cal.scaleB || 1);
  const scaledX = correctedX * (cal.scaleC || 1);

  // Step 3: Apply counter-rotation to correct for physical sensor tilt
  const cosA = Math.cos(cal.thetaA || 0);
  const sinA = Math.sin(cal.thetaA || 0);
  const cosB = Math.cos(cal.thetaB || 0);
  const sinB = Math.sin(cal.thetaB || 0);
  const cosC = Math.cos(cal.thetaC || 0);
  const sinC = Math.sin(cal.thetaC || 0);

  // This is a standard 3D rotation matrix application (Z-Y-X order)
  let rotX = scaledX * cosB - scaledZ * sinB;
  let rotZ = scaledX * sinB + scaledZ * cosB;
  let rotY = scaledY;
  
  let finalX = rotX * cosA + rotY * sinA;
  let finalY = -rotX * sinA + rotY * cosA;
  let finalZ = rotZ;

  let tempY = finalY;
  finalY = tempY * cosC - finalZ * sinC;
  finalZ = tempY * sinC + finalZ * cosC;

  // Step 4: Convert final LSB values to angles in degrees
  const gA = finalY / SENSITIVITY;
  const gB = finalZ / SENSITIVITY;
  const gC = finalX / SENSITIVITY;

  const finalAngleA = Math.asin(Math.max(-1, Math.min(1, gA))) * (180 / Math.PI);
  const finalAngleB = Math.asin(Math.max(-1, Math.min(1, gB))) * (180 / Math.PI);
  const finalAngleC = Math.asin(Math.max(-1, Math.min(1, gC))) * (180 / Math.PI);
  
  return { 
    a: finalAngleA || 0, b: finalAngleB || 0, c: finalAngleC || 0,
    rawA: rawY, rawB: rawZ, rawC: rawX
  };
};