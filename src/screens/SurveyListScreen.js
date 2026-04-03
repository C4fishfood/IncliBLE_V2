import React, { useEffect, useState, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, Alert, Platform } from 'react-native';
import { loadProjects, saveProjects } from '../utils/storage';
import { useIsFocused } from '@react-navigation/native';
import { generateCsvString } from '../utils/exportUtils';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { zip } from 'react-native-zip-archive';

// Helper function to format the date as HHMMDDMMYY
const formatDate = (date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    return `${hours}${minutes}${day}${month}${year}`;
};

const SurveyListScreen = ({ route, navigation }) => {
  const { project: initialProject, borehole: initialBorehole } = route.params;

  const [project, setProject] = useState(initialProject);
  const [borehole, setBorehole] = useState(initialBorehole);
  const [surveySessions, setSurveySessions] = useState(initialBorehole.surveySessions || []);
  const isFocused = useIsFocused();

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedSessionIds, setSelectedSessionIds] = useState({});
  const selectedCount = Object.keys(selectedSessionIds).filter(id => selectedSessionIds[id]).length;

  const refreshData = async () => {
    const allProjects = await loadProjects();
    const currentProject = allProjects.find(p => p.id === initialProject.id);
    if (currentProject) {
      const currentBorehole = currentProject.surveys.find(b => b.id === initialBorehole.id);
      if (currentBorehole) {
        setProject(currentProject);
        setBorehole(currentBorehole);
        setSurveySessions(currentBorehole.surveySessions || []);
      } else {
        console.warn("Borehole not found, navigating back.");
        navigation.goBack();
      }
    } else {
      console.warn("Project not found, navigating back.");
      navigation.goBack();
    }
    setIsSelectionMode(false);
    setSelectedSessionIds({});
  };

  useEffect(() => {
    if (isFocused) {
      refreshData();
    }
  }, [isFocused]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={toggleSelectionMode} style={{ paddingHorizontal: 15 }}>
          <Text style={styles.headerButtonText}>{isSelectionMode ? 'Cancel' : 'Select'}</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, isSelectionMode]);

  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedSessionIds({});
  };

  const handleStartNewSurvey = async () => {
    const newSession = {
      sessionId: `sid-${Date.now()}`,
      date: formatDate(new Date()),
      readings: [],
    };

    const allProjects = await loadProjects();
    const projectIndex = allProjects.findIndex(p => p.id === project.id);
    if (projectIndex === -1) return;

    const boreholeIndex = allProjects[projectIndex].surveys.findIndex(b => b.id === borehole.id);
    if (boreholeIndex === -1) return;

    if (!allProjects[projectIndex].surveys[boreholeIndex].surveySessions) {
      allProjects[projectIndex].surveys[boreholeIndex].surveySessions = [];
    }
    allProjects[projectIndex].surveys[boreholeIndex].surveySessions.push(newSession);

    await saveProjects(allProjects);

    navigation.navigate('Survey', {
      project: allProjects[projectIndex],
      borehole: allProjects[projectIndex].surveys[boreholeIndex],
      session: newSession
    });
  };

  const handleDeleteSelected = () => {
    if (selectedCount === 0) return;
    Alert.alert(
      `Delete ${selectedCount} Session${selectedCount > 1 ? 's' : ''}`,
      `Are you sure you want to permanently delete the selected survey session${selectedCount > 1 ? 's' : ''}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const allProjects = await loadProjects();
            const projectIndex = allProjects.findIndex(p => p.id === project.id);
            if (projectIndex === -1) return;
            const boreholeIndex = allProjects[projectIndex].surveys.findIndex(b => b.id === borehole.id);
            if (boreholeIndex === -1) return;

            allProjects[projectIndex].surveys[boreholeIndex].surveySessions =
              allProjects[projectIndex].surveys[boreholeIndex].surveySessions.filter(s => !selectedSessionIds[s.sessionId]);

            await saveProjects(allProjects);
            setSelectedSessionIds({});
            setIsSelectionMode(false);
            refreshData();
          }
        }
      ]
    );
  };

  const handleExportSelected = async () => {
      if (selectedCount === 0) return;

      const sessionsToExport = surveySessions.filter(s => selectedSessionIds[s.sessionId]);
      const tempDir = RNFS.TemporaryDirectoryPath;
      const filePaths = [];
      let filesGenerated = 0;

      try {
          await RNFS.unlink(tempDir).catch(err => {
            if (err.code !== 'ENOENT') console.error("Cleanup error:", err);
           });
          await RNFS.mkdir(tempDir);

          for (const session of sessionsToExport) {
              const csvString = generateCsvString(project, borehole, session);
              const fileName = `${project.number}_${borehole.id}_${session.date}.csv`;
              const filePath = `${tempDir}/${fileName}`;
              await RNFS.writeFile(filePath, csvString, 'utf8');
              filePaths.push(filePath);
              filesGenerated++;
          }

          if (filesGenerated === 0) {
              Alert.alert("No Data", "Selected sessions have no survey data to export.");
              return;
          }

          let shareUrl = `file://${filePaths[0]}`;
          let shareType = 'text/csv';
          let shareFilename = filePaths[0].split('/').pop();

          if (filesGenerated > 1) {
              const zipFileName = `${project.number}_${borehole.id}_Export.zip`;
              const zipFilePath = `${tempDir}/${zipFileName}`;
              const pathsToZip = filePaths.map(fp => fp.replace('file://', ''));
              await zip(pathsToZip, zipFilePath);
              shareUrl = `file://${zipFilePath}`;
              shareType = Platform.OS === 'ios' ? 'com.pkware.zip-archive' : 'application/zip';
              shareFilename = zipFileName;
              console.log('ZIP file created at:', zipFilePath);
          }

          await Share.open({
              url: shareUrl,
              type: shareType,
              title: 'Export Survey Data',
              subject: `Survey Data Export`,
              filename: shareFilename,
              failOnCancel: false,
          });

      } catch (error) {
          console.error('Export Error:', error);
          Alert.alert('Export Failed', `Could not export data: ${error.message}`);
      } finally {
          setIsSelectionMode(false);
          setSelectedSessionIds({});
          filePaths.forEach(fp => RNFS.unlink(fp.replace('file://', '')).catch(err => console.error("Cleanup error:", err)));
      }
  };

  // --- THIS IS THE FIX ---
  // Restore the logic to handle both navigation and selection
  const handleItemPress = (item) => {
    if (isSelectionMode) {
        // We are in selection mode: toggle the item's selection state
        setSelectedSessionIds(prev => ({ 
            ...prev, 
            [item.sessionId]: !prev[item.sessionId] 
        }));
    } else {
        // We are NOT in selection mode: navigate to the detail screen
        if (item && item.readings && item.readings.length > 0) {
             navigation.navigate('SurveyDetail', { project: project, borehole: borehole });
        } else if (!item || !item.readings || item.readings.length === 0) {
             Alert.alert("No Data", "This survey session has no readings to display.");
        } else {
            console.error("Missing project or borehole data for navigation:", project, borehole);
            Alert.alert("Error", "Could not open survey details.");
        }
    }
  };

  const renderSessionItem = ({ item }) => {
    const isSelected = !!selectedSessionIds[item.sessionId];
    const readingsCount = Array.isArray(item.readings) ? item.readings.length : 0;
    return (
        <TouchableOpacity
          style={[styles.sessionItem, isSelected && styles.sessionItemSelected]}
          onPress={() => handleItemPress(item)}
        >
            {isSelectionMode && (
                <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
                    {isSelected && <Text style={styles.checkboxCheck}>✓</Text>}
                </View>
            )}
            <View style={styles.sessionInfoContainer}>
                <Text style={styles.sessionDate}>Survey: {item.date || 'Unknown Date'}</Text>
                <Text style={styles.sessionInfo}>{readingsCount} readings</Text>
            </View>
        </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Project: {project?.name || 'Loading...'}</Text>
        <Text style={styles.headerText}>Borehole: {borehole?.id || 'Loading...'}</Text>
      </View>
      <FlatList
        data={surveySessions}
        renderItem={renderSessionItem}
        keyExtractor={(item) => item.sessionId || String(Math.random())}
        ListHeaderComponent={<Text style={styles.listTitle}>Survey Sessions</Text>}
        ListEmptyComponent={<Text style={styles.emptyListText}>No survey sessions found.</Text>}
        contentContainerStyle={{ paddingHorizontal: 15, flexGrow: 1, paddingBottom: isSelectionMode ? 80 : 20 }}
        extraData={selectedSessionIds} // This is critical for re-rendering selections
      />

      {isSelectionMode ? (
          <View style={[styles.footer, styles.selectionFooter]}>
              <TouchableOpacity onPress={handleExportSelected} disabled={selectedCount === 0}>
                  <Text style={[styles.actionButtonText, selectedCount === 0 && styles.disabledText]}>Export ({selectedCount})</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDeleteSelected} disabled={selectedCount === 0}>
                  <Text style={[styles.actionButtonText, styles.deleteActionText, selectedCount === 0 && styles.disabledText]}>Delete ({selectedCount})</Text>
              </TouchableOpacity>
          </View>
      ) : (
          <View style={styles.footer}>
              <TouchableOpacity style={styles.button} onPress={handleStartNewSurvey}>
                  <Text style={styles.buttonText}>Start New Survey</Text>
              </TouchableOpacity>
          </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f7' },
  headerButtonText: { color: '#007AFF', fontSize: 17 },
  header: { padding: 15, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#ddd' },
  headerText: { fontSize: 16, fontWeight: '500', color: '#333' },
  listTitle: { fontSize: 24, fontWeight: 'bold', marginVertical: 15, paddingHorizontal: 5 },
  sessionItem: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginBottom: 10,
    elevation: 2,
    alignItems: 'center',
    paddingLeft: 10,
  },
  sessionItemSelected: {
      backgroundColor: '#e0f7ff',
  },
  checkbox: {
    height: 24,
    width: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#007bff',
    marginRight: 15,
    alignItems: 'center',
    justifyContent: 'center'
  },
  checkboxChecked: {
    backgroundColor: '#007bff'
  },
  checkboxCheck: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  sessionInfoContainer: {
      flex: 1,
      paddingVertical: 20,
      paddingRight: 20,
  },
  sessionDate: {
    fontSize: 16,
    fontWeight: '600'
  },
  sessionInfo: {
    fontSize: 14,
    color: '#666',
    marginTop: 4
  },
  emptyListText: { textAlign: 'center', marginTop: 50, fontSize: 16, color: '#888' },
  footer: {
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    backgroundColor: '#f8f8f8',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  selectionFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      height: 70,
  },
  button: { backgroundColor: '#003366', paddingVertical: 15, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontSize: 18, fontWeight: 'bold' },
  actionButtonText: {
      color: '#007AFF',
      fontSize: 17,
      fontWeight: '600',
  },
  deleteActionText: {
      color: '#FF3B30',
  },
  disabledText: {
      color: '#a9a9a9',
  },
});

export default SurveyListScreen;