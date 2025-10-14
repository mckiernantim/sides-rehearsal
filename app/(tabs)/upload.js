import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import ApiService from '../../services/ApiService';
import StorageService from '../../services/StorageService';

export default function UploadScreen() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');

  const handleUpload = async () => {
    try {
      setUploading(true);
      setProgress('Selecting file...');

      // Pick and classify
      const classification = await ApiService.pickAndClassifyScript(
        (status) => setProgress(status)
      );

      setProgress('Saving script...');

      // Save locally
      const scriptId = await StorageService.saveScript(
        classification.title || 'Untitled Script',
        classification
      );

      setProgress('Done!');

      // Navigate to script detail
      setTimeout(() => {
        router.replace(`/script-detail?scriptId=${scriptId}`);
      }, 500);

    } catch (error) {
      console.error('Upload failed:', error);
      Alert.alert('Upload Failed', error.message);
      setUploading(false);
      setProgress('');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Upload Script</Text>
        <Text style={styles.subtitle}>
          Select a PDF screenplay to get started
        </Text>

        {uploading ? (
          <View style={styles.uploadingContainer}>
            <ActivityIndicator size="large" color="#2196F3" />
            <Text style={styles.progressText}>{progress}</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleUpload}
          >
            <Text style={styles.uploadButtonText}>Choose PDF</Text>
          </TouchableOpacity>
        )}

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>What happens next?</Text>
          <Text style={styles.infoText}>
            • We'll analyze your script{'\n'}
            • Extract scenes and characters{'\n'}
            • Store it locally on your device{'\n'}
            • Your script never leaves your phone
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    marginBottom: 40,
  },
  uploadButton: {
    backgroundColor: '#2196F3',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  uploadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  progressText: {
    color: '#999',
    fontSize: 16,
    marginTop: 16,
  },
  infoBox: {
    marginTop: 40,
    padding: 20,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#999',
    lineHeight: 22,
  },
});
