const http = require('http');

const options = {
    hostname: 'localhost',
    port: 3003,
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
        console.log('BODY:', data.substring(0, 500)); // Truncate body
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.end();
