# Manual smoke tests

Run the API and web app in two terminals (or `npm run dev`). Use PowerShell `Invoke-RestMethod` or curl.

```powershell
# Health and initial world
Invoke-RestMethod http://localhost:4000/api/health
Invoke-RestMethod http://localhost:4000/api/state

# Add an unverified football rumor
$rumor = Invoke-RestMethod -Method Post http://localhost:4000/api/context -ContentType 'application/json' -Body (@{type='rumor';title='A possible transfer';body='Two clubs are monitoring the situation; no confirmation.';sector='football';source='Transfer Radar'} | ConvertTo-Json)
$rumor.status

# Confirm it (only after an in-world source has verified it)
Invoke-RestMethod -Method Patch "http://localhost:4000/api/context/$($rumor.id)" -ContentType 'application/json' -Body '{"status":"confirmed"}'

# Advance two simulated days
Invoke-RestMethod -Method Post http://localhost:4000/api/simulate -ContentType 'application/json' -Body '{"days":2}'

# Create a contact and interact
$contact = Invoke-RestMethod -Method Post http://localhost:4000/api/relationships -ContentType 'application/json' -Body '{"name":"Jordan","role":"teammate"}'
Invoke-RestMethod -Method Post "http://localhost:4000/api/relationships/$($contact.id)/interact" -ContentType 'application/json' -Body '{"type":"conversation","delta":5}'
```

Note: the demo uses a single local world and demo identity unless a registered token is supplied. It is not a multiplayer security test.
