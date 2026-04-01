let scanResult = null;
let isScanning = false;

async function handleScan() {
    if (isScanning) return;
    
    isScanning = true;
    const scanBtn = document.getElementById('scanBtn');
    scanBtn.textContent = 'Scanning...';
    scanBtn.disabled = true;
    
    try {
        // Get the active tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        // Check if we're on YouTube
        if (!tab.url || !tab.url.includes('youtube.com')) {
            throw new Error('This extension only works on YouTube');
        }
        
        // Try to send message to content script with timeout
        let response;
        try {
            response = await Promise.race([
                chrome.tabs.sendMessage(tab.id, { action: "SCAN_VIDEO" }),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000))
            ]);
        } catch (msgError) {
            // If message fails, try to inject content script
            console.log('Content script not loaded, injecting...');
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['content-scripts.js']
            });
            
            // Wait a bit for the script to load
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Try again
            response = await chrome.tabs.sendMessage(tab.id, { action: "SCAN_VIDEO" });
        }
        
        if (response) {
            scanResult = response;
            displayResult(response);
        } else {
            scanResult = {
                isAI: false,
                label: "Unable to scan",
                confidence: 0
            };
            displayResult(scanResult);
        }
    } catch (error) {
        console.error('Scan error:', error);
        
        let errorMessage = "Scan error";
        
        if (error.message.includes('Could not establish connection')) {
            errorMessage = "Page content not loaded - refresh the page";
        } else if (error.message.includes('YouTube')) {
            errorMessage = error.message;
        } else if (error.message.includes('Timeout')) {
            errorMessage = "Page is loading - try again in a moment";
        } else {
            errorMessage = "Scan error - refresh the page";
        }
        
        scanResult = {
            isAI: false,
            label: errorMessage,
            confidence: 0
        };
        displayResult(scanResult);
    } finally {
        isScanning = false;
        scanBtn.textContent = 'Scan Video';
        scanBtn.disabled = false;
    }
}

function displayResult(result) {
    const resultDiv = document.getElementById('result');
    const icon = document.getElementById('icon');
    const title = document.getElementById('title');
    const details = document.getElementById('details');
    const detailedAnalysis = document.getElementById('detailedAnalysis');
    const analysisItems = document.getElementById('analysisItems');
    
    resultDiv.style.display = 'block';
    
    // Handle the new AI-enhanced result format
    let finalResult = result;
    
    // If we have the new format with finalDecision, use that
    if (result.finalDecision) {
        finalResult = result.finalDecision;
    } else if (result.isAI !== undefined && result.label) {
        // Legacy format
        finalResult = {
            isAI: result.isAI,
            confidence: result.confidence,
            reason: result.label,
            method: "Traditional Analysis",
            combinedScore: result.score || 0
        };
    }
    
    if (finalResult.isAI) {
        resultDiv.className = 'result ai';
        icon.textContent = '🤖';
        title.textContent = 'AI Content Detected';
    } else {
        resultDiv.className = 'result natural';
        icon.textContent = '✅';
        title.textContent = 'Natural Content';
    }
    
    // Display detailed information
    let detailText = `${finalResult.reason} (Confidence: ${finalResult.confidence}%)`;
    
    // Add method information
    if (finalResult.method) {
        detailText += `\nMethod: ${finalResult.method}`;
    }
    
    // Add score if available
    if (finalResult.combinedScore !== undefined) {
        detailText += ` - Score: ${finalResult.combinedScore}`;
    }
    
    details.textContent = detailText;
    
    // Show detailed analysis
    if (result.traditional && result.traditional.details) {
        detailedAnalysis.style.display = 'block';
        analysisItems.innerHTML = '';
        
        // Add AI method results first
        if (result.localAI || result.cloudAI) {
            const aiMethodsSection = document.createElement('div');
            aiMethodsSection.style.marginBottom = '10px';
            aiMethodsSection.innerHTML = '<h4 style="margin: 0 0 5px 0; font-size: 12px; color: #3b82f6;">AI Model Analysis:</h4>';
            
            if (result.localAI) {
                const localAIItem = createAnalysisItem('Local AI (Gemini Nano)', result.localAI.isAI, result.localAI.reason, result.localAI.confidence);
                aiMethodsSection.appendChild(localAIItem);
            }
            
            if (result.cloudAI) {
                const cloudAIItem = createAnalysisItem('Cloud AI (Gemini API)', result.cloudAI.isAI, result.cloudAI.reason, result.cloudAI.confidence);
                aiMethodsSection.appendChild(cloudAIItem);
            }
            
            analysisItems.appendChild(aiMethodsSection);
        }
        
        // Add traditional analysis section
        const traditionalSection = document.createElement('div');
        traditionalSection.innerHTML = '<h4 style="margin: 10px 0 5px 0; font-size: 12px; color: #84cc16;">Traditional Analysis:</h4>';
        
        // Create analysis items with new precise categories
        const analyses = [
            { label: 'Official YouTube Label', value: result.traditional.details.officialAI, type: 'boolean', weight: 100 },
            { label: 'High-Value AI Hashtags', value: result.traditional.details.highValueHashtags, type: 'boolean', weight: 35 },
            { label: 'AI Tool Mentions', value: result.traditional.details.aiToolMentions, type: 'boolean', weight: 25 },
            { label: 'Explicit AI Phrases', value: result.traditional.details.explicitAIPhrases, type: 'boolean', weight: 30 },
            { label: 'AI in Title', value: result.traditional.details.titleAIExplicit, type: 'boolean', weight: 25 },
            { label: 'AI Discussion in Comments', value: result.traditional.details.commentsAIDiscussion, type: 'boolean', weight: 15 },
            { label: 'AI-Focused Channel', value: result.traditional.details.explicitAIChannel, type: 'boolean', weight: 20 },
            { label: 'Generated Thumbnail', value: result.traditional.details.hasGeneratedThumbnail, type: 'boolean', weight: 15 },
            { label: 'New Channel + High Quality', value: result.traditional.details.isNewChannelWithHighQuality, type: 'boolean', weight: 8 }
        ];
        
        analyses.forEach(analysis => {
            const item = createTraditionalAnalysisItem(analysis);
            traditionalSection.appendChild(item);
        });
        
        analysisItems.appendChild(traditionalSection);
        
        // Add score bar
        const scoreItem = document.createElement('div');
        scoreItem.className = 'analysis-item';
        scoreItem.style.marginTop = '8px';
        
        const scoreLabel = document.createElement('span');
        scoreLabel.className = 'analysis-label';
        scoreLabel.textContent = 'Traditional Score';
        
        const scoreValue = document.createElement('span');
        scoreValue.className = 'analysis-value';
        scoreValue.textContent = `${result.traditional.score}/150`;
        
        scoreItem.appendChild(scoreLabel);
        scoreItem.appendChild(scoreValue);
        analysisItems.appendChild(scoreItem);
        
        // Add score progress bar with better color coding
        const scoreBar = document.createElement('div');
        scoreBar.className = 'score-bar';
        
        const scoreFill = document.createElement('div');
        scoreFill.className = 'score-fill';
        scoreFill.style.width = `${Math.min((result.traditional.score / 150) * 100, 100)}%`;
        
        // Color based on confidence level
        if (result.traditional.score >= 80) {
            scoreFill.style.background = '#ef4444'; // Red for definite AI
        } else if (result.traditional.score >= 60) {
            scoreFill.style.background = '#f97316'; // Orange for highly likely
        } else if (result.traditional.score >= 40) {
            scoreFill.style.background = '#eab308'; // Yellow for possible
        } else if (result.traditional.score >= 20) {
            scoreFill.style.background = '#84cc16'; // Light green for some indicators
        } else {
            scoreFill.style.background = '#22c55e'; // Green for no AI
        }
        
        scoreBar.appendChild(scoreFill);
        analysisItems.appendChild(scoreBar);
        
        // Add threshold explanations
        const thresholdInfo = document.createElement('div');
        thresholdInfo.style.marginTop = '8px';
        thresholdInfo.style.fontSize = '10px';
        thresholdInfo.style.opacity = '0.6';
        thresholdInfo.innerHTML = `
            Detection Thresholds:<br>
            • 80+: Definitely AI<br>
            • 60-79: Highly Likely AI<br>
            • 40-59: Possibly AI<br>
            • 20-39: Some Indicators<br>
            • <20: No AI Indicators
        `;
        analysisItems.appendChild(thresholdInfo);
        
    } else {
        detailedAnalysis.style.display = 'none';
    }
}

// Helper function to create AI method analysis item
function createAnalysisItem(methodName, isAI, reason, confidence) {
    const item = document.createElement('div');
    item.className = 'analysis-item';
    
    const label = document.createElement('span');
    label.className = 'analysis-label';
    label.textContent = methodName;
    
    const value = document.createElement('span');
    value.className = 'analysis-value';
    value.textContent = isAI ? 'AI Detected' : 'Not AI';
    value.className += isAI ? ' negative' : ' positive';
    
    item.appendChild(label);
    item.appendChild(value);
    
    // Add reason and confidence as sub-items
    if (reason && confidence > 0) {
        const reasonItem = document.createElement('div');
        reasonItem.style.fontSize = '10px';
        reasonItem.style.opacity = '0.7';
        reasonItem.style.marginLeft = '10px';
        reasonItem.style.marginTop = '2px';
        reasonItem.textContent = `${reason} (${confidence}% confidence)`;
        item.appendChild(reasonItem);
    }
    
    return item;
}

// Helper function to create traditional analysis item
function createTraditionalAnalysisItem(analysis) {
    const item = document.createElement('div');
    item.className = 'analysis-item';
    
    const label = document.createElement('span');
    label.className = 'analysis-label';
    label.textContent = analysis.label;
    
    const value = document.createElement('span');
    value.className = 'analysis-value';
    
    if (analysis.type === 'boolean') {
        value.textContent = analysis.value ? `✓ +${analysis.weight}` : '✗ 0';
        value.className += analysis.value ? ' positive' : ' negative';
    }
    
    item.appendChild(label);
    item.appendChild(value);
    
    return item;
}

// Add event listener when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    const scanBtn = document.getElementById('scanBtn');
    if (scanBtn) {
        scanBtn.addEventListener('click', handleScan);
    }
});
