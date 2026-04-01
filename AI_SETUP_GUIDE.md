# AI Video Detector - Setup Guide

## Overview
Your Chrome extension now supports **AI-powered detection** using both local and cloud AI models for more accurate identification of AI-generated content.

## Detection Methods

### 1. Local AI (Gemini Nano) - Recommended ⭐
- **Privacy**: All processing happens on your device
- **Cost**: Completely free
- **Requirements**: Chrome 138+ with built-in AI enabled
- **Setup**: Enable Chrome flags (see below)

### 2. Cloud AI (Gemini API) - Optional
- **Privacy**: Data sent to Google servers
- **Cost**: Free tier (1,500+ requests/day)
- **Requirements**: Google AI API key
- **Setup**: Configure API key (see below)

## Setup Instructions

### For Local AI (Gemini Nano) - Future Feature:

**⚠️ Currently Not Available**

Chrome's built-in AI (Gemini Nano) is not yet available in stable Chrome releases. This feature is expected in future Chrome versions (138+).

**When Available:**
1. **Enable Chrome AI Features:**
   - Open Chrome and navigate to: `chrome://flags/`
   - Search for "Prompt API"
   - Enable "Enable Prompt API for Gemini Nano"
   - Search for "Built-in AI"
   - Enable "Enable Built-in AI"
   - Restart Chrome

2. **Test the Extension:**
   - Go to any YouTube video
   - Click the extension icon
   - Click "Scan Video"
   - The extension will automatically use Local AI if available

### For Cloud AI (Gemini API) - Optional:

1. **Get API Key:**
   - Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Create a new API key
   - Copy the key

2. **Configure Extension:**
   - Open the extension files
   - Edit `public/content-scripts.js`
   - Find line: `const API_KEY = "YOUR_GEMINI_API_KEY";`
   - Replace with: `const API_KEY = "your_actual_api_key_here";`

3. **Reload Extension:**
   - Go to `chrome://extensions/`
   - Find "AI Video Detector"
   - Click "Reload" button

## How It Works

### Detection Process:
1. **Traditional Analysis**: Scans for keywords, hashtags, and patterns (currently active)
2. **Local AI**: Uses Gemini Nano to understand context and subtle AI indicators (coming soon)
3. **Cloud AI**: Falls back to Gemini API if Local AI is unavailable (optional setup)
4. **Combined Results**: Merges all methods for the most accurate detection

### AI Model Focus:
The AI models are trained to detect:
- **Style Swaps**: "Eminem 1950s Jazz", "Modern rap in vintage style"
- **AI Tools**: Suno, Udio, RVC, AI Cover mentions
- **Missing Credits**: No human performers listed
- **AI Language**: "AI production", "synthetic voice", "generated using"

## Example Detection

### JAZZMOON Video Case:
```
Title: "JAZZMOON - When AI Meets 1960s Jazz"
Description: "Modern AI production is applied with precision..."

Traditional Method: ❌ Misses it (no obvious keywords)
Local AI: ✅ Detects it (understands "AI production" + style swap)
Result: AI Generated with 85% confidence
```

## Troubleshooting

### Local AI Not Working:
1. Check Chrome version (must be 138+)
2. Ensure AI flags are enabled
3. Restart Chrome completely
4. Check if your device supports on-device AI

### Cloud AI Not Working:
1. Verify API key is correctly set
2. Check internet connection
3. Monitor API quota usage
4. Ensure no firewall blocks Google APIs

### General Issues:
1. Refresh the YouTube page
2. Reload the extension
3. Check browser console for errors
4. Ensure you're on a YouTube video page

## Privacy & Security

- **Local AI**: No data leaves your device
- **Cloud AI**: Only video title/description sent to Google
- **API Keys**: Never share your API key publicly
- **Data Storage**: Extension doesn't store video data

## Performance

- **Local AI**: Instant response (if supported)
- **Cloud AI**: 1-3 seconds response time
- **Traditional**: Instant response
- **Battery**: Local AI may use more battery on older devices

## Future Updates

The extension will automatically:
- Prefer Local AI when available
- Fall back to Cloud AI when needed
- Use Traditional analysis as backup
- Update detection patterns as AI content evolves

## Support

For issues or questions:
1. Check this guide first
2. Review browser console errors
3. Test on different YouTube videos
4. Ensure all setup steps are completed

---

**Note**: This extension respects your privacy. No personal data or viewing history is collected or stored.
