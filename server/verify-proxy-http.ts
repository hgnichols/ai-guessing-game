
import axios from 'axios';

const BASE_URL = 'http://localhost:3001/api';

async function verifyProxyHttp() {
    try {
        console.log('🔍 Fetching daily picture game data...');
        const gameResponse = await axios.get(`${BASE_URL}/daily-game/today/picture`, {
            headers: {
                'x-session-id': 'verify-script-session'
            }
        });

        if (!gameResponse.data || !gameResponse.data.pairs || gameResponse.data.pairs.length === 0) {
            console.error('❌ No game data or pairs found.');
            return;
        }

        const firstPair = gameResponse.data.pairs[0];
        const firstImage = firstPair.images[0];

        // Extract ID from the image URL or object if available
        // The service returns objects with id and imageUrl
        const imageId = firstImage.id;
        const imageUrl = firstImage.imageUrl;

        console.log(`✅ Found image ID: ${imageId}`);
        console.log(`✅ Image URL from API: ${imageUrl}`);

        // Construct the proxy URL manually to be sure
        const proxyUrl = `${BASE_URL}/images/${imageId}.png`;
        console.log(`🚀 Requesting proxy URL: ${proxyUrl}`);

        const imageResponse = await axios.get(proxyUrl, {
            responseType: 'arraybuffer'
        });

        console.log(`Response Status: ${imageResponse.status}`);
        console.log(`Content-Type: ${imageResponse.headers['content-type']}`);
        console.log(`Content-Length: ${imageResponse.data.length} bytes`);

        if (imageResponse.status === 200 && imageResponse.headers['content-type']?.startsWith('image/')) {
            console.log('✅ Verification SUCCESS: Image proxied successfully.');
        } else {
            console.error('❌ Verification FAILED: Invalid response.');
        }

    } catch (error) {
        console.error('❌ Verification failed:', error.message);
        if (error.response) {
            console.error('Response status:', error.response.status);
            console.error('Response data:', error.response.data.toString());
        }
    }
}

verifyProxyHttp();
