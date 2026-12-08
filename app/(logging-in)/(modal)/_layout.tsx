import { Stack } from "expo-router";
import React from "react";
export default function ModalLayout() {
    return (
        <Stack screenOptions={{
            headerShown: false,
            presentation: 'modal',
            animation: 'slide_from_bottom'  
        }}>
            <Stack.Screen name="videoModal" options={{ headerShown: false }} />
            <Stack.Screen name="messageModal" options={{ headerShown: true }} />
            <Stack.Screen name="configuration" options={{ headerShown: false }} />
            <Stack.Screen name='addDeviceModal' options={{headerShown:false}}></Stack.Screen>
            <Stack.Screen name="dataBoardDevices" options={{ headerShown: false }} />
            <Stack.Screen
                name="dataBoardDeviceDetail"
                options={{ headerShown: false, animation: 'slide_from_right' }}
            />
        </Stack>
    );
}