// test-rate-limit.js
// Usage: node test-rate-limit.js
const URL = 'http://localhost:5000/api/auth/login';

(async () => {
    for (let i = 1; i <= 7; i++) {
        const res = await fetch(URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'test@example.com',
                password: `wrong-password-${i}`,
            }),
        });

        const data = await res.json();
        console.log(`Attempt ${i}: status ${res.status} - ${data.message}`);
    }
})();