const http = require('http');

// ID from previous output: cmilu5o8m0008zffngmnhhaqr (Wait, the output showed cmilu5o8m0008zffngmnhhaqr as the ID in imageUrl? No, let's check the log again carefully)
// "imageUrl": "/api/images/cmilu5o8m0008zffngmnhhaqr"
// Wait, the id in the object was "cmilu5o8m0008zffnpeh50u5o" but the imageUrl had "cmilu5o8m0008zffngmnhhaqr".
// Ah, the log output was a bit mixed.
// Let's just fetch the main endpoint again, parse the ID, and then fetch the image.

const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/daily-game/today/picture',
    method: 'GET',
    headers: { 'x-session-id': 'debug' }
};

http.get(options, (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
        const json = JSON.parse(data);
        const firstImageId = json.pairs[0].images[0].id;
        console.log('Fetching image for ID:', firstImageId);

        const imgOptions = {
            hostname: 'localhost',
            port: 3001,
            path: `/api/images/${firstImageId}`,
            method: 'GET'
        };

        http.get(imgOptions, (imgRes) => {
            console.log('Image Status:', imgRes.statusCode);
            console.log('Content-Type:', imgRes.headers['content-type']);
            console.log('Content-Length:', imgRes.headers['content-length']);
        });
    });
});
