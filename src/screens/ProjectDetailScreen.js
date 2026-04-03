import React, { useState, useEffect, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, Alert, Platform } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { loadProjects, saveProjects } from '../utils/storage';
import { generateCsvString } from '../utils/exportUtils';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { zip } from 'react-native-zip-archive';

const ProjectDetailScreen = ({ route, navigation }) => {
  const initialProject = route.params?.project || {};

  const [project, setProject] = useState(initialProject);
  const [boreholes, setBoreholes] = useState(initialProject?.surveys || []);
  const isFocused = useIsFocused();

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedBoreholeIds, setSelectedBoreholeIds] = useState({});
  const selectedCount = Object.keys(selectedBoreholeIds).filter(id => selectedBoreholeIds[id]).length;

  const refreshProjectDetails = async () => {
    if (!initialProject?.id) {
        console.error("ProjectDetailScreen opened with invalid project ID.");
        Alert.alert("Error", "Could not load project details.", [{ text: "OK", onPress: () => navigation.goBack() }]);
        return;
    }
    const allProjects = await loadProjects();
    const currentProject = allProjects.find(p => p.id === initialProject.id);
    if (currentProject) {
      setProject(currentProject);
      setBoreholes(currentProject.surveys || []);
    } else {
      navigation.goBack();
    }
    // Don't reset selection on every refresh, only when exiting mode
    // setIsSelectionMode(false);
    // setSelectedBoreholeIds({});
  };

  useEffect(() => {
    if (isFocused) {
      refreshProjectDetails();
    }
  }, [isFocused, initialProject?.id]);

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
    setSelectedBoreholeIds({}); // Clear selections when toggling mode
  };

  const handleDeleteSelected = () => {
    if (selectedCount === 0) return;
    Alert.alert(
      `Delete ${selectedCount} Borehole${selectedCount > 1 ? 's' : ''}`,
      `Are you sure you want to permanently delete the selected borehole${selectedCount > 1 ? 's' : ''} and all associated data?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const allProjects = await loadProjects();
            const projectIndex = allProjects.findIndex(p => p.id === project.id);
            if (projectIndex === -1) return;

            allProjects[projectIndex].surveys = allProjects[projectIndex].surveys.filter(b => !selectedBoreholeIds[b.id]);

            await saveProjects(allProjects);
            setSelectedBoreholeIds({});
            setIsSelectionMode(false); // Exit selection mode after delete
            refreshProjectDetails();
          }
        }
      ]
    );
  };

  const handleExportSelected = async () => { /* ... export function from previous correct version ... */ };

  const handleItemPress = (item) => {
    if (isSelectionMode) {
        // --- THIS IS THE FIX for selection ---
        // Correctly toggle the boolean value for the ID
        setSelectedBoreholeIds(prev => ({ ...prev, [item.id]: !prev[item.id] }));
    } else {
        // --- THIS IS THE FIX for navigation ---
        // Ensure project and borehole data is valid before navigating
        if (project && item) {
            navigation.navigate('SurveyList', { project: project, borehole: item });
        } else {
            console.error("Missing project or borehole data for navigation:", project, item);
            Alert.alert("Error", "Cannot open survey list.");
        }
    }
  };

  const renderBoreholeItem = ({ item }) => {
    const isSelected = !!selectedBoreholeIds[item.id];
    return (
        <TouchableOpacity
          style={[styles.boreholeItem, isSelected && styles.itemSelected]}
          onPress={() => handleItemPress(item)}
        >
            {isSelectionMode && (
                <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
                    {isSelected && <Text style={styles.checkboxCheck}>✓</Text>}
                </View>
            )}
            <View style={styles.itemInfoContainer}>
                <Text style={styles.boreholeId}>{item.id}</Text>
                <Text style={styles.boreholeInfo}>Depth: {item.depth}m</Text>
            </View>
            {!isSelectionMode && <Text style={styles.arrow}>›</Text>}
        </TouchableOpacity>
    );
  };

  if (!project?.id) {
    return ( <SafeAreaView style={styles.container}><Text>Loading...</Text></SafeAreaView> );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.projectHeader}>
        <View>
          <Text style={styles.headerLabel}>Project Name</Text>
          <Text style={styles.headerText}>{project.name}</Text>
        </View>
        <View style={{alignItems: 'flex-end'}}>
          <Text style={styles.headerLabel}>Project Number</Text>
          <Text style={styles.headerText}>{project.number}</Text>
        </View>
      </View>

      <FlatList
        data={boreholes}
        renderItem={renderBoreholeItem}
        keyExtractor={item => item.id}
        ListHeaderComponent={<Text style={styles.listTitle}>Boreholes</Text>}
        ListEmptyComponent={<Text style={styles.emptyListText}>No boreholes added yet.</Text>}
        contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: isSelectionMode ? 80 : 20 }}
        // --- THIS IS THE FIX for re-rendering selection ---
        extraData={selectedBoreholeIds}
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
              <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('AddBorehole', { projectId: project.id })}>
                  <Text style={styles.buttonText}>Add Borehole</Text>
              </TouchableOpacity>
          </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f7' },
  headerButtonText: { color: '#007AFF', fontSize: 17 },
  projectHeader: { backgroundColor: '#ffffff', padding: 15, borderBottomWidth: 1, borderBottomColor: '#ddd', flexDirection: 'row', justifyContent: 'space-between' },
  headerLabel: { fontSize: 12, color: '#666' },
  headerText: { fontSize: 14, fontWeight: '600', color: '#003366' },
  listTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginVertical: 15, paddingHorizontal: 5 },
  boreholeItem: { flexDirection: 'row', backgroundColor: '#ffffff', borderRadius: 8, marginBottom: 10, elevation: 2, alignItems: 'center', paddingLeft: 10 },
  itemSelected: { backgroundColor: '#e0f7ff' },
  checkbox: { height: 24, width: 24, borderRadius: 12, borderWidth: 2, borderColor: '#007bff', marginRight: 15, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: '#007bff' },
  checkboxCheck: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  itemInfoContainer: { flex: 1, paddingVertical: 15, paddingRight: 10 },
  boreholeId: { fontSize: 16, fontWeight: 'bold' },
  boreholeInfo: { fontSize: 14, color: '#555', marginTop: 4 },
  arrow: { fontSize: 24, color: '#ccc', paddingRight: 10 },
  emptyListText: { textAlign: 'center', marginTop: 50, fontSize: 16, color: '#888' },
  footer: { padding: 15, borderTopWidth: 1, borderTopColor: '#ddd', backgroundColor: '#f8f8f8', position: 'absolute', bottom: 0, left: 0, right: 0 },
  selectionFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 70 },
  button: { flex: 1, backgroundColor: '#003366', paddingVertical: 15, borderRadius: 8, alignItems: 'center', marginHorizontal: 5 },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  actionButtonText: { color: '#007AFF', fontSize: 17, fontWeight: '600' },
  deleteActionText: { color: '#FF3B30' },
  disabledText: { color: '#a9a9a9' },
});

export default ProjectDetailScreen;