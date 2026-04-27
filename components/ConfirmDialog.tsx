import { useState } from 'react';
import { Modal, View, Text, Pressable } from 'react-native';

interface DialogState {
  title: string;
  message?: string;
  confirmLabel?: string;
  showCancel: boolean;
  resolve: (value: boolean) => void;
}

function Dialog({ state }: { state: DialogState }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => state.resolve(false)}>
      <View className="flex-1 items-center justify-center bg-black/60 px-6">
        <View className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-6">
          <Text className="text-gray-900 dark:text-white font-semibold text-lg text-center mb-3">
            {state.title}
          </Text>
          {state.message ? (
            <Text className="text-gray-600 dark:text-gray-300 text-base text-center mb-6">
              {state.message}
            </Text>
          ) : null}
          <View className={`flex-row gap-3${!state.showCancel ? ' justify-center' : ''}`}>
            {state.showCancel && (
              <Pressable
                className="flex-1 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 items-center"
                onPress={() => state.resolve(false)}
              >
                <Text className="text-gray-800 dark:text-white font-medium">Cancel</Text>
              </Pressable>
            )}
            <Pressable
              className={`py-3 rounded-xl bg-blue-600 items-center${state.showCancel ? ' flex-1' : ' px-8'}`}
              onPress={() => state.resolve(true)}
            >
              <Text className="text-white font-medium">{state.confirmLabel ?? 'OK'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function useDialog() {
  const [state, setState] = useState<DialogState | null>(null);

  const alertDialog = (title: string, message?: string): Promise<void> =>
    new Promise((resolve) => {
      setState({
        title,
        message,
        showCancel: false,
        resolve: () => {
          resolve();
          setState(null);
        },
      });
    });

  const confirmDialog = (
    title: string,
    message?: string,
    confirmLabel?: string
  ): Promise<boolean> =>
    new Promise((resolve) => {
      setState({
        title,
        message,
        confirmLabel,
        showCancel: true,
        resolve: (value) => {
          resolve(value);
          setState(null);
        },
      });
    });

  const dialogElement = state ? <Dialog state={state} /> : null;

  return { alertDialog, confirmDialog, dialogElement };
}
