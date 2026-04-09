// Jest setup file — runs before all test suites

// Set env variables for API client
// Mock async-storage (required by zustand queue store persist)
import '@react-native-async-storage/async-storage/jest/async-storage-mock';

process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';

// Mock react-native-reanimated to avoid worklets babel plugin in test env
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
