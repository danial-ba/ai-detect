// stores/videoStore.ts
import { defineStore } from 'pinia'

export const useVideoStore = defineStore('video', {
  state: () => ({
    currentVideo: {
      id: '',
      isAI: false,
      confidence: 0,
      labelSource: ''
    },
    history: [] as string[] // لیست ID ویدیوهای اسکن شده
  }),
  actions: {
    setVideoData(data: any) {
      this.currentVideo = data
      if (!this.history.includes(data.id)) {
        this.history.push(data.id)
      }
    }
  }
})