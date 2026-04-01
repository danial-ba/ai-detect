// public/content-script.js

// AI Detection Functions

// Option 1: Gemini Nano (Built-in & Free)
async function detectWithLocalAI(title, description) {
    try {
        // 1. Check if the browser supports built-in AI
        if (typeof ai === 'undefined') {
            return { isAI: false, reason: "Local AI not available in this browser version", confidence: 0 };
        }
        
        const capabilities = await ai.languageModel.capabilities();
        if (capabilities.available === 'no') {
            return { isAI: false, reason: "Local AI not supported", confidence: 0 };
        }

        // 2. Create a "Reasoning" session
        const session = await ai.languageModel.create({
            systemPrompt: `You are a specialist in detecting AI-generated music and videos. 
            Look specifically for: 
            - Style-swaps (e.g., 'Eminem 1950s Jazz', 'Modern rap in vintage style')
            - Mention of AI tools (Suno, Udio, RVC, AI Cover)
            - Lack of human performer credits (no singer, studio, band mentioned)
            - Phrases like "AI production", "generated using", "synthetic voice"
            - Music covers that seem too perfect or stylistically impossible
            
            Respond ONLY in JSON format: {"isAI": boolean, "confidence": 0-100, "reason": "string"}`
        });

        // 3. Prompt the model
        const prompt = `Analyze this YouTube video for AI generation indicators.
        Title: ${title}
        Description: ${description}`;
        
        const response = await session.prompt(prompt);
        
        // Parse the JSON response
        try {
            const result = JSON.parse(response);
            return {
                isAI: result.isAI,
                reason: result.reason,
                confidence: result.confidence,
                method: "Local AI (Gemini Nano)"
            };
        } catch (parseError) {
            // Fallback if JSON parsing fails
            const isAI = response.toLowerCase().includes('yes') || 
                        response.toLowerCase().includes('ai generated') ||
                        response.toLowerCase().includes('synthetic');
            return {
                isAI: isAI,
                reason: response.substring(0, 100),
                confidence: isAI ? 70 : 30,
                method: "Local AI (Gemini Nano)"
            };
        }
    } catch (error) {
        console.error('Local AI detection failed:', error);
        return { isAI: false, reason: "Local AI error: " + error.message, confidence: 0 };
    }
}

// Option 2: Gemini API (Free Tier Cloud)
async function detectWithCloudAI(title, description) {
    try {
        // Note: In production, you should use a proxy or Firebase to hide the API key
        const API_KEY = "YOUR_GEMINI_API_KEY"; // User needs to replace this
        
        if (API_KEY === "YOUR_GEMINI_API_KEY") {
            return { isAI: false, reason: "Gemini API key not configured", confidence: 0 };
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;

        const payload = {
            contents: [{
                parts: [{
                    text: `Analyze this YouTube video metadata for AI-generated content:
                    
                    Title: ${title}
                    Description: ${description}
                    
                    Look for:
                    1. AI music generation tools (Suno, Udio, RVC, AI Cover)
                    2. Style swaps or impossible combinations
                    3. Lack of human credits
                    4. "AI production" or similar phrases
                    
                    Answer with JSON: {"isAI": boolean, "confidence": 0-100, "reason": "string"}`
                }]
            }]
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        const text = data.candidates[0].content.parts[0].text;
        
        // Parse the JSON response
        try {
            const result = JSON.parse(text);
            return {
                isAI: result.isAI,
                reason: result.reason,
                confidence: result.confidence,
                method: "Cloud AI (Gemini API)"
            };
        } catch (parseError) {
            // Fallback if JSON parsing fails
            const isAI = text.toLowerCase().includes('true') || 
                        text.toLowerCase().includes('ai generated');
            return {
                isAI: isAI,
                reason: text.substring(0, 100),
                confidence: isAI ? 80 : 20,
                method: "Cloud AI (Gemini API)"
            };
        }
    } catch (error) {
        console.error('Cloud AI detection failed:', error);
        return { isAI: false, reason: "Cloud AI error: " + error.message, confidence: 0 };
    }
}

// Enhanced main function that combines all detection methods
async function detectAIWithAllMethods(title, description) {
    const results = {
        traditional: null,
        localAI: null,
        cloudAI: null,
        finalDecision: null
    };

    // Get traditional detection result
    results.traditional = getYoutubeMetadata();

    // Try local AI first (most private)
    results.localAI = await detectWithLocalAI(title, description);

    // If local AI is not available or has low confidence, try cloud AI
    if (!results.localAI.isAI && results.localAI.confidence < 50) {
        results.cloudAI = await detectWithCloudAI(title, description);
    }

    // Combine results for final decision
    const aiMethods = [results.localAI, results.cloudAI].filter(r => r && r.confidence > 0);
    const traditionalScore = results.traditional.score;
    
    if (aiMethods.length > 0) {
        // If any AI method detected AI, give it strong weight
        const aiDetected = aiMethods.some(method => method.isAI);
        const avgAIConfidence = aiMethods.reduce((sum, method) => sum + method.confidence, 0) / aiMethods.length;
        
        if (aiDetected) {
            results.finalDecision = {
                isAI: true,
                confidence: Math.max(avgAIConfidence, traditionalScore),
                reason: `AI Detection: ${aiMethods.find(m => m.isAI).reason}`,
                method: aiMethods.find(m => m.isAI).method,
                combinedScore: Math.max(avgAIConfidence, traditionalScore)
            };
        } else {
            // AI methods say not AI, but traditional method might disagree
            results.finalDecision = {
                isAI: traditionalScore >= 40,
                confidence: traditionalScore >= 40 ? traditionalScore : Math.max(avgAIConfidence, 10),
                reason: traditionalScore >= 40 ? "Traditional detection indicators" : "AI models confirm not AI-generated",
                method: traditionalScore >= 40 ? "Traditional Analysis" : "AI Model Analysis",
                combinedScore: traditionalScore
            };
        }
    } else {
        // Fall back to traditional method only
        results.finalDecision = {
            isAI: results.traditional.isAI,
            confidence: results.traditional.confidence,
            reason: results.traditional.label,
            method: "Traditional Analysis Only",
            combinedScore: traditionalScore
        };
    }

    return results;
}

// Main metadata scanning function
function getYoutubeMetadata() {
    const videoId = new URLSearchParams(window.location.search).get('v');
    
    // 1. Check official YouTube AI label
    const aiLabel = document.querySelector('yt-attributed-string#clarification-content');
    const isOfficialAI = aiLabel ? aiLabel.innerText.toLowerCase().includes('synthetic') : false;
    
    // 2. Enhanced description analysis
    const description = document.querySelector('#description-inner')?.innerText || "";
    const descriptionLower = description.toLowerCase();
    
    // More precise AI hashtags (weighted by specificity)
    const highValueHashtags = /#aiart|#aiartwork|#midjourneyart|#stablediffusion|#dalle2|#dalle3|#aiartist|#digitalartai|#generatedart|#aiillustration/i.test(descriptionLower);
    const mediumValueHashtags = /#ai|#generated|#sora|#runway|#midjourney|#dalle|#chatgpt|#openai/i.test(descriptionLower);
    const lowValueHashtags = /#artificialintelligence|#machinelearning|#deeplearning|#neuralnetwork/i.test(descriptionLower);
    
    // Enhanced AI keywords with context
    const explicitAIPhrases = /ai generated|artificial intelligence generated|made with ai|created using ai|ai assisted|ai powered|ai enhanced|ai driven/i.test(descriptionLower);
    const aiToolMentions = /midjourney|dall-e|stablediffusion|runwayml|sora|leonardo|firefly|copilot|bard|claude|gemini/i.test(descriptionLower);
    const technicalAITerms = /machine learning|deep learning|neural network|generative ai|text to image|image generation|ai model/i.test(descriptionLower);
    const visualAIIindicators = /digital painting|3d render|computer graphics|cg artwork|digital artwork|virtual influencer|synthetic media/i.test(descriptionLower);
    
    // 3. Enhanced title analysis
    const title = document.querySelector('h1.ytd-video-primary-info-renderer')?.innerText || 
                  document.querySelector('h1.title')?.innerText || 
                  document.title || "";
    const titleLower = title.toLowerCase();
    
    const titleAIExplicit = /ai generated|made by ai|created with ai|artificial intelligence/i.test(titleLower);
    const titleAITools = /midjourney|dall-e|stablediffusion|runway|sora/i.test(titleLower);
    const titleAIImplicit = /digital art|3d art|computer generated|virtual|synthetic/i.test(titleLower);
    
    // 4. Enhanced comments analysis
    const commentsText = document.querySelectorAll('#content-text')?.length > 0 ? 
        Array.from(document.querySelectorAll('#content-text')).map(el => el.innerText).join(' ').toLowerCase() : "";
    
    const commentsAIDiscussion = /this is ai|looks like ai|ai generated|made by ai|fake ai|synthetic|computer generated/i.test(commentsText);
    const commentsAITools = /midjourney|dall-e|stablediffusion|chatgpt used/i.test(commentsText);
    const commentsAIDebate = /real or ai|is this ai|ai or human|fake or real/i.test(commentsText);
    
    // 5. Enhanced channel analysis
    const channelName = document.querySelector('#channel-name a')?.innerText || 
                       document.querySelector('.ytd-channel-name a')?.innerText || "";
    const channelLower = channelName.toLowerCase();
    
    const explicitAIChannel = /ai.*art|ai.*studio|ai.*creator|artificial.*artist|digital.*artist.*ai/i.test(channelLower);
    const aiToolChannel = /midjourney|dall-e|stablediffusion|runway.*ml/i.test(channelLower);
    const techChannel = /ai.*tech|artificial.*intelligence|machine.*learning|digital.*art|cg.*artist/i.test(channelLower);
    
    // 6. Video metadata analysis
    const uploadDate = document.querySelector('#publish-date')?.innerText || "";
    const viewCount = document.querySelector('#view-count')?.innerText || "";
    const likeCount = document.querySelector('#count')?.innerText || "";
    
    // Check for suspicious patterns (very new channels with high-quality content)
    const isNewChannelWithHighQuality = uploadDate.includes('hours ago') || uploadDate.includes('days ago');
    const hasUnusualEngagement = viewCount && likeCount && parseInt(viewCount) > 10000 && parseInt(likeCount) < parseInt(viewCount) * 0.01;
    
    // 7. Visual content analysis (if available)
    const thumbnailElement = document.querySelector('ytd-thumbnail img');
    const thumbnailSrc = thumbnailElement?.src || "";
    const hasGeneratedThumbnail = thumbnailSrc.includes('generated') || thumbnailSrc.includes('ai');
    
    // Calculate weighted score
    let aiScore = 0;
    let confidence = 0;
    let label = "No AI Indicators";
    
    // Official YouTube label (highest weight)
    if (isOfficialAI) {
        aiScore += 100;
    }
    
    // Description analysis (weighted by specificity)
    if (highValueHashtags) aiScore += 35;
    if (mediumValueHashtags) aiScore += 25;
    if (lowValueHashtags) aiScore += 15;
    if (explicitAIPhrases) aiScore += 30;
    if (aiToolMentions) aiScore += 25;
    if (technicalAITerms) aiScore += 15;
    if (visualAIIindicators) aiScore += 20;
    
    // Title analysis
    if (titleAIExplicit) aiScore += 25;
    if (titleAITools) aiScore += 20;
    if (titleAIImplicit) aiScore += 10;
    
    // Comments analysis
    if (commentsAIDiscussion) aiScore += 15;
    if (commentsAITools) aiScore += 20;
    if (commentsAIDebate) aiScore += 10;
    
    // Channel analysis
    if (explicitAIChannel) aiScore += 20;
    if (aiToolChannel) aiScore += 25;
    if (techChannel) aiScore += 10;
    
    // Behavioral patterns
    if (isNewChannelWithHighQuality) aiScore += 8;
    if (hasUnusualEngagement) aiScore += 5;
    if (hasGeneratedThumbnail) aiScore += 15;
    
    // Determine confidence and label based on score
    if (aiScore >= 80) {
        confidence = Math.min(aiScore, 98);
        label = "Definitely AI Generated";
    } else if (aiScore >= 60) {
        confidence = Math.min(aiScore + 10, 90);
        label = "Highly Likely AI Generated";
    } else if (aiScore >= 40) {
        confidence = aiScore + 5;
        label = "Possibly AI Generated";
    } else if (aiScore >= 20) {
        confidence = Math.max(aiScore - 10, 10);
        label = "Some AI Indicators";
    } else {
        confidence = Math.max(aiScore, 0);
        label = "No AI Indicators";
    }

    return {
        id: videoId,
        isAI: aiScore >= 40,
        label: label,
        confidence: confidence,
        score: aiScore,
        details: {
            officialAI: isOfficialAI,
            highValueHashtags: highValueHashtags,
            mediumValueHashtags: mediumValueHashtags,
            explicitAIPhrases: explicitAIPhrases,
            aiToolMentions: aiToolMentions,
            titleAIExplicit: titleAIExplicit,
            titleAITools: titleAITools,
            commentsAIDiscussion: commentsAIDiscussion,
            explicitAIChannel: explicitAIChannel,
            aiToolChannel: aiToolChannel,
            isNewChannelWithHighQuality: isNewChannelWithHighQuality,
            hasGeneratedThumbnail: hasGeneratedThumbnail
        }
    };
}

// Listen for popup messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "SCAN_VIDEO") {
        // Get title and description for AI analysis
        const title = document.querySelector('h1.ytd-video-primary-info-renderer')?.innerText || 
                     document.querySelector('h1.title')?.innerText || 
                     document.title || "";
        const description = document.querySelector('#description-inner')?.innerText || "";
        
        // Use enhanced AI detection
        detectAIWithAllMethods(title, description).then(results => {
            sendResponse(results);
        }).catch(error => {
            console.error('AI detection failed:', error);
            // Fallback to traditional method
            const fallbackResult = getYoutubeMetadata();
            sendResponse({
                traditional: fallbackResult,
                localAI: null,
                cloudAI: null,
                finalDecision: {
                    isAI: fallbackResult.isAI,
                    confidence: fallbackResult.confidence,
                    reason: fallbackResult.label,
                    method: "Traditional Analysis (Fallback)",
                    combinedScore: fallbackResult.score
                }
            });
        });
        
        return true; // Required for async communication
    }
    
    // New action to get AI detection status
    if (request.action === "CHECK_AI_STATUS") {
        checkAIAvailability().then(status => {
            sendResponse(status);
        });
        return true;
    }
    
    return true;
});

// Check AI availability
async function checkAIAvailability() {
    const status = {
        localAI: false,
        cloudAI: false,
        localAIError: null,
        cloudAIError: null
    };
    
    // Check local AI
    try {
        if (typeof ai === 'undefined') {
            status.localAIError = "AI API not available in this browser version";
        } else {
            const capabilities = await ai.languageModel.capabilities();
            status.localAI = capabilities.available !== 'no';
            if (!status.localAI) {
                status.localAIError = "Local AI not supported or not enabled";
            }
        }
    } catch (error) {
        status.localAIError = error.message;
    }
    
    // Check cloud AI (basic check)
    try {
        const API_KEY = "YOUR_GEMINI_API_KEY";
        status.cloudAI = API_KEY !== "YOUR_GEMINI_API_KEY";
        if (!status.cloudAI) {
            status.cloudAIError = "API key not configured";
        }
    } catch (error) {
        status.cloudAIError = error.message;
    }
    
    return status;
}