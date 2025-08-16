# Security Implementation Guide

## Admin Endpoint Protection

The admin endpoints are now protected with authentication and rate limiting to prevent unauthorized access.

### Protected Endpoints

- `POST /api/daily-game/admin/generate-content` - Triggers daily content generation
- `GET /api/daily-game/admin/scheduler-status` - Gets scheduler status

### Authentication Setup

1. **Set Admin Key**: Add `ADMIN_API_KEY` to your environment variables:
   ```bash
   # Generate a secure random key (recommended: 32+ characters)
   ADMIN_API_KEY=your-very-secure-admin-key-here-change-this
   ```

2. **Generate Secure Key**: Use a secure random generator:
   ```bash
   # Using Node.js
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   
   # Using OpenSSL
   openssl rand -hex 32
   ```

### Using Protected Endpoints

To access admin endpoints, include the `X-Admin-Key` header:

```bash
# Example: Trigger content generation
curl -X POST https://your-server.com/api/daily-game/admin/generate-content \
  -H "X-Admin-Key: your-admin-key-here" \
  -H "Content-Type: application/json"

# Example: Check scheduler status
curl -X GET https://your-server.com/api/daily-game/admin/scheduler-status \
  -H "X-Admin-Key: your-admin-key-here"
```

### Rate Limiting

Admin endpoints are rate-limited to prevent abuse:
- **Limit**: 5 requests per hour per IP address
- **Window**: 1 hour (3600 seconds)
- **Response**: HTTP 429 when limit exceeded

### Security Features

1. **Authentication**: Requires valid admin key
2. **Rate Limiting**: Prevents brute force and abuse
3. **Logging**: All admin access attempts are logged
4. **Error Handling**: Secure error messages without information disclosure

### Error Responses

#### 401 Unauthorized (Missing Key)
```json
{
  "error": "Unauthorized",
  "message": "Admin key required. Provide X-Admin-Key header."
}
```

#### 401 Unauthorized (Invalid Key)
```json
{
  "error": "Unauthorized", 
  "message": "Invalid admin key"
}
```

#### 429 Too Many Requests
```json
{
  "error": "Too Many Requests",
  "message": "Admin endpoint rate limit exceeded. Try again in 45 minutes.",
  "retryAfter": 2700
}
```

#### 500 Server Error (Missing Config)
```json
{
  "error": "Server configuration error",
  "message": "Admin authentication not properly configured"
}
```

### Deployment Checklist

- [ ] Set `ADMIN_API_KEY` environment variable
- [ ] Use a secure, randomly generated key (32+ characters)
- [ ] Keep the admin key secret and secure
- [ ] Rotate the admin key periodically
- [ ] Monitor admin endpoint access logs
- [ ] Test authentication before deploying

### Security Best Practices

1. **Key Management**:
   - Use a secure random generator for keys
   - Store keys securely (environment variables, not code)
   - Rotate keys regularly (monthly/quarterly)
   - Use different keys for different environments

2. **Access Control**:
   - Only share admin keys with authorized personnel
   - Use separate keys for different admin users if needed
   - Revoke access by changing the key

3. **Monitoring**:
   - Monitor admin endpoint usage
   - Set up alerts for failed authentication attempts
   - Log all admin actions for audit trails

4. **Network Security**:
   - Use HTTPS in production
   - Consider IP whitelisting for admin endpoints
   - Use VPN or private networks when possible

### Testing Authentication

Test the protection is working:

```bash
# Should fail without key
curl -X POST https://your-server.com/api/daily-game/admin/generate-content
# Expected: 401 Unauthorized

# Should fail with wrong key  
curl -X POST https://your-server.com/api/daily-game/admin/generate-content \
  -H "X-Admin-Key: wrong-key"
# Expected: 401 Unauthorized

# Should succeed with correct key
curl -X POST https://your-server.com/api/daily-game/admin/generate-content \
  -H "X-Admin-Key: your-correct-admin-key"
# Expected: 200 OK with success message
```

## Additional Security Measures

### CORS Configuration
Update CORS settings to be more restrictive in production.

### Input Validation
Consider adding request validation middleware for all endpoints.

### Logging
Implement comprehensive security logging for monitoring and auditing.

### Rate Limiting
Consider adding rate limiting to other endpoints as well.