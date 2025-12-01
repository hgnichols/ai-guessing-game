const http = require('http');

const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/daily-game/today/picture',
    method: 'GET',
    headers: {
        'x-session-id': 'debug-session-id'
    }
};

const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    res.setEncoding('utf8');
    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
    });
    res.on('end', () => {
        console.log('BODY LENGTH:', data.length);
        if (res.statusCode === 200) {
            const json = JSON.parse(data);
            console.log('First Pair Images:', JSON.stringify(json.pairs[0].images, null, 2));
        } else {
            console.log('BODY:', data.substring(0, 500));
        }
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.end();
