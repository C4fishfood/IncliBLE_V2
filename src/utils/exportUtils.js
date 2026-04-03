// In src/utils/exportUtils.js

/**
 * Helper to format date as "DD/MM/YYYY HH:mm" for DigiPro
 */
const formatDigiProDate = (isoDateString) => {
  if (!isoDateString) return '';
  const date = new Date(isoDateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
};

/**
 * Generates a DigiPro 2 compatible CSV string.
 */
export const generateCsvString = (project, borehole, session) => {
  if (!project || !borehole || !session || !session.readings) {
    return '';
  }

  // Sort readings by depth (Shallow to Deep)
  const sortedReadings = [...session.readings].sort((a, b) => a.depth - b.depth);
  const numDepths = sortedReadings.length;
  
  // Calculate Depth Ranges for the Header
  const depthTop = sortedReadings.length > 0 ? sortedReadings[0].depth : 0;
  const depthBottom = sortedReadings.length > 0 ? sortedReadings[sortedReadings.length - 1].depth : 0;
  // Assuming uniform interval based on first two readings, default to 0.5 if 1 reading
  let depthInterval = 0.5;
  if (sortedReadings.length >= 2) {
    depthInterval = Math.abs(sortedReadings[1].depth - sortedReadings[0].depth);
  }

  // --- BLOCK 1: INSTALLATION HEADER ---
  // Row 1: Field Names
  const installHeaderLabels = "Headings,Site,Installation,Description,A0Dir,Depth Top,Depth Bottom,Depth Interval,Depth Offset,Latitude,Longitude,Elevation,Instrument Constant,Orientation Correction,DepthUnits,DisplayUnits,";
  
  // Row 2: Data
  // Note: We leave some fields blank (,,) matching your example structure.
  // You can map project.name to 'Site' and borehole.id to 'Installation'
  const installRow = [
    "Installation v1",
    "", // Empty column
    project.name || "", // Site
    "", // Empty column
    borehole.id || "", // Installation
    "0", // A0Dir
    depthTop, // Depth Top
    depthBottom, // Depth Bottom
    depthInterval, // Depth Interval
    "0", // Depth Offset
    "0", // Latitude
    "0", // Longitude
    "0", // Elevation
    "25000", // Instrument Constant
    "0", // Orientation Correction
    "Meters", // DepthUnits
    "dm", // DisplayUnits (DigiPro metric code)
    "" // Trailing comma
  ].join(",");

  // --- BLOCK 2: SURVEY HEADER ---
  // Row 3: Field Names
  const surveyHeaderLabels = "Headings,Survey DateTime,Num Passes,Num Depths,Sensor SN,Actl Cnst,Rotation A,Rotation B,Bias A,Bias B,Sensitivity A,Sensitivity B,Operator,SurveyType,Settlement Corrected,CutAtBottom,Water Level";

  // Row 4: Data
  const surveyRow = [
    "Survey v2",
    formatDigiProDate(session.date),
    "1", // Num Passes
    numDepths, // Num Depths
    "", // Sensor SN (can add if you have it)
    "25000", // Actl Cnst
    "0", // Rotation A
    "0", // Rotation B
    "0", // Bias A
    "0", // Bias B
    "1", // Sensitivity A
    "1", // Sensitivity B
    "", // Operator
    "0", // SurveyType
    "FALSE", // Settlement Corrected
    "FALSE", // CutAtBottom
    "0" // Water Level
  ].join(",");

  // --- BLOCK 3: DATA ROWS ---
  // Header: Depth,A0,A180,B0,B180
  // Note: DigiPro examples typically ignore C-axis. I have excluded C here to match your example.
  const dataHeader = "Depth,A0,A180,B0,B180";

  const dataRows = sortedReadings.map(r => {
    // We expect the readings to already be converted to INTEGERS in SurveyScreen.js
    // If a value is missing (null), we leave it empty.
    const a0 = r.a0 !== null ? r.a0 : '';
    const a180 = r.a180 !== null ? r.a180 : '';
    const b0 = r.b0 !== null ? r.b0 : '';
    const b180 = r.b180 !== null ? r.b180 : '';
    
    return `${r.depth},${a0},${a180},${b0},${b180}`;
  }).join("\n");

  // Combine all parts
  return [
    installHeaderLabels,
    installRow,
    surveyHeaderLabels,
    surveyRow,
    dataHeader,
    dataRows
  ].join("\n");
};