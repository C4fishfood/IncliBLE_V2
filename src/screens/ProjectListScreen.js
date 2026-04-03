import React, { useState, useEffect, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, Alert, Platform } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { loadProjects, saveProjects } from '../utils/storage';
import { generateCsvString } from '../utils/exportUtils';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { zip } from 'react-native-zip-archive';

const ProjectListScreen = ({ navigation }) => {
  const [projects, setProjects] = useState([]);
  const isFocused = useIsFocused();
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedProjectIds, setSelectedProjectIds] = useState({});
  const selectedCount = Object.keys(selectedProjectIds).filter(id => selectedProjectIds[id]).length;

  const fetchProjects = async () => {
    const data = await loadProjects();
    setProjects(data);
    // Don't reset selection here, only when toggling mode or after action
    // setIsSelectionMode(false);
    // setSelectedProjectIds({});
  };

  useEffect(() => {
    if (isFocused) {
      fetchProjects();
       // Reset selection state when screen becomes focused
      setIsSelectionMode(false);
      setSelectedProjectIds({});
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
    setSelectedProjectIds({});
  };

  // --- THIS IS THE FIX for delete ---
  const handleDeleteSelected = () => {
    if (selectedCount === 0) return;
    Alert.alert(
      `Delete ${selectedCount} Project${selectedCount > 1 ? 's' : ''}`,
      `Are you sure you want to permanently delete the selected project${selectedCount > 1 ? 's' : ''} and all associated data?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          // Make sure the onPress function is async
          onPress: async () => {
            const currentProjects = await loadProjects();
            const newProjects = currentProjects.filter(p => !selectedProjectIds[p.id]);
            await saveProjects(newProjects); // Await the save
            setSelectedProjectIds({});
            setIsSelectionMode(false);
            await fetchProjects(); // Await the refresh
          }
        }
      ]
    );
  };

  const handleExportSelected = async () => { /* ... export function from previous correct version ... */ };

  const handleItemPress = (item) => {
    if (isSelectionMode) {
        setSelectedProjectIds(prev => ({ ...prev, [item.id]: !prev[item.id] }));
    } else {
        if (item && item.id) {
            navigation.navigate('ProjectDetail', { project: item });
        } else {
            console.error("Invalid project item pressed:", item);
            Alert.alert("Error", "Could not open project details.");
        }
    }
  };

  const renderProjectItem = ({ item }) => {
    const isSelected = !!selectedProjectIds[item.id];
    return (
        <TouchableOpacity
          style={[styles.projectItem, isSelected && styles.itemSelected]}
          onPress={() => handleItemPress(item)}
        >
            {isSelectionMode && (
                <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
                    {isSelected && <Text style={styles.checkboxCheck}>✓</Text>}
                </View>
            )}
            <View style={styles.itemInfoContainer}>
                <Text style={styles.projectName}>{item.name}</Text>
                <Text style={styles.projectNumber}>{item.number}</Text>
            </View>
            {!isSelectionMode && <Text style={styles.arrow}>›</Text>}
        </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={projects}
        renderItem={renderProjectItem}
        keyExtractor={item => item.id}
        ListHeaderComponent={<Text style={styles.listTitle}>All Projects</Text>}
        ListEmptyComponent={<Text style={styles.emptyListText}>No projects yet. Tap '+' to add one!</Text>}
        contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: isSelectionMode ? 80 : 20 }}
        extraData={selectedProjectIds} // Ensure FlatList re-renders when selection changes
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
          <TouchableOpacity
            style={styles.fab}
            onPress={() => navigation.navigate('AddProject')}
          >
            <Text style={styles.fabText}>+</Text>
          </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f0f4f7' },
    headerButtonText: { color: '#007AFF', fontSize: 17 },
    listTitle: { fontSize: 24, fontWeight: 'bold', color: '#333', marginVertical: 15, paddingHorizontal: 5 },
    projectItem: { flexDirection: 'row', backgroundColor: '#ffffff', borderRadius: 8, marginBottom: 10, elevation: 3, alignItems: 'center', paddingLeft: 10 },
    itemSelected: { backgroundColor: '#e0f7ff' },
    checkbox: { height: 24, width: 24, borderRadius: 12, borderWidth: 2, borderColor: '#007bff', marginRight: 15, alignItems: 'center', justifyContent: 'center' },
    checkboxChecked: { backgroundColor: '#007bff' },
    checkboxCheck: { color: 'white', fontWeight: 'bold', fontSize: 14 },
    itemInfoContainer: { flex: 1, paddingVertical: 20, paddingRight: 10 },
    projectName: { fontSize: 16, fontWeight: '600' },
    projectNumber: { fontSize: 14, color: '#666', marginTop: 4 },
    arrow: { fontSize: 24, color: '#ccc', paddingRight: 10 },
    emptyListText: { textAlign: 'center', marginTop: 50, fontSize: 16, color: '#888' },
    fab: { position: 'absolute', right: 30, bottom: 30, width: 60, height: 60, borderRadius: 30, backgroundColor: '#003366', justifyContent: 'center', alignItems: 'center', elevation: 8 },
    fabText: { fontSize: 30, color: '#ffffff', lineHeight: 32 },
    footer: { padding: 15, borderTopWidth: 1, borderTopColor: '#ddd', backgroundColor: '#f8f8f8', position: 'absolute', bottom: 0, left: 0, right: 0 },
    selectionFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 70 },
    actionButtonText: { color: '#007AFF', fontSize: 17, fontWeight: '600' },
    deleteActionText: { color: '#FF3B30' },
    disabledText: { color: '#a9a9a9' },
});

export default ProjectListScreen;