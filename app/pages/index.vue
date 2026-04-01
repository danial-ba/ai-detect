<template>
  <div style="width: 300px; padding: 20px; background: #111; color: white;">
    <h1 style="font-size: 18px; margin-bottom: 15px;">AI Detector</h1>
    
    <div v-if="scanResult" style="margin-bottom: 15px; padding: 10px; border-radius: 5px;"
         :style="scanResult.isAI ? 'background: rgba(239, 68, 68, 0.1); border: 1px solid #ef4444;' : 'background: rgba(34, 197, 94, 0.1); border: 1px solid #22c55e;'">
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 5px;">
        <span style="font-size: 16px;">{{ scanResult.isAI ? '🤖' : '✅' }}</span>
        <span style="font-weight: bold; font-size: 14px;">
          {{ scanResult.isAI ? 'محتوای AI تایید شده' : 'محتوای طبیعی' }}
        </span>
      </div>
      <p style="font-size: 12px; opacity: 0.8; margin: 0;">
        {{ scanResult.label }} (اطمینان: {{ scanResult.confidence }}%)
      </p>
    </div>
    
    <button 
      @click="handleScan" 
      style="width: 100%; padding: 10px; background: #2563eb; color: white; cursor: pointer; margin-top: 10px; border: none; border-radius: 5px; font-size: 14px;"
      :disabled="isScanning"
    >
      {{ isScanning ? 'در حال اسکن...' : 'اسکن ویدیو' }}
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const scanResult = ref(null)
const isScanning = ref(false)

const handleScan = async () => {
  isScanning.value = true
  
  try {
    // Get the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    
    // Send message to content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: "SCAN_VIDEO" })
    
    if (response) {
      scanResult.value = response
    } else {
      scanResult.value = {
        isAI: false,
        label: "قادر به اسکن نیست",
        confidence: 0
      }
    }
  } catch (error) {
    console.error('Scan error:', error)
    scanResult.value = {
      isAI: false,
      label: "خطا در اسکن - صفحه را رفرش کنید",
      confidence: 0
    }
  } finally {
    isScanning.value = false
  }
}
</script>