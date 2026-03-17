import AsyncStorage from '@react-native-async-storage/async-storage';
import { CompanyMemo } from '../types';

const MEMOS_KEY = '@memos';

export const getMemos = async (): Promise<CompanyMemo[]> => {
  try {
    const jsonValue = await AsyncStorage.getItem(MEMOS_KEY);
    if (jsonValue != null) {
      const memos = JSON.parse(jsonValue);
      // Convert date strings back to Date objects
      return memos.map((m: any) => ({
        ...m,
        createdAt: new Date(m.createdAt),
      }));
    }
  } catch (e) {
    console.error('Failed to get memos', e);
  }
  return [];
};

export const saveMemo = async (memo: CompanyMemo): Promise<void> => {
  try {
    const memos = await getMemos();
    const existingIndex = memos.findIndex(m => m.id === memo.id);
    let newMemos;
    
    if (existingIndex >= 0) {
      // Update existing memo
      newMemos = [...memos];
      newMemos[existingIndex] = memo;
    } else {
      // Add new memo
      newMemos = [memo, ...memos];
    }
    
    const jsonValue = JSON.stringify(newMemos);
    await AsyncStorage.setItem(MEMOS_KEY, jsonValue);
  } catch (e) {
    console.error('Failed to save memo', e);
    throw e;
  }
};

export const deleteMemo = async (id: string): Promise<void> => {
  try {
    const memos = await getMemos();
    const newMemos = memos.filter(m => m.id !== id);
    const jsonValue = JSON.stringify(newMemos);
    await AsyncStorage.setItem(MEMOS_KEY, jsonValue);
  } catch (e) {
    console.error('Failed to delete memo', e);
    throw e;
  }
};

export const deleteMemos = async (ids: string[]): Promise<void> => {
  try {
    const memos = await getMemos();
    const newMemos = memos.filter(m => !ids.includes(m.id));
    const jsonValue = JSON.stringify(newMemos);
    await AsyncStorage.setItem(MEMOS_KEY, jsonValue);
  } catch (e) {
    console.error('Failed to delete memos', e);
    throw e;
  }
};

// For testing/development
export const clearAllMemos = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(MEMOS_KEY);
  } catch (e) {
    console.error('Failed to clear memos', e);
  }
};
