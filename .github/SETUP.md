# GitHub Repository Setup Guide

## Repository Configuration

### Description
Use the content from `.github/DESCRIPTION.md`:
```
Board Server API specifications, Postman collections, and validation tests for Trello and Wekan compatibility. Enables drop-in replacement of Trello/Wekan with a minimal board server for career-ops synchronization.
```

### Topics
Add these topics from `.github/TOPICS.txt`:
```
board-server
trello-api
wekan-api
postman-collections
api-testing
career-ops
job-tracking
kanban-board
api-specification
contract-testing
```

## GitHub Secrets Configuration

To enable the Postman publish workflow, configure these **repository secrets** in GitHub:

### 1. POSTMAN_API_KEY
**Value:** Your Postman API key (from Postman settings)
**How to get:**
- Go to [Postman Account Settings](https://web.postman.co/settings/me/api-keys)
- Generate a new API key or copy existing one

### 2. POSTMAN_WORKSPACE_ID
**Value:** `98b2cb78-5794-4900-a888-af1f64f29467`
**Workspace URL:** https://go.postman.co/workspace/98b2cb78-5794-4900-a888-af1f64f29467

## Configuration Steps

1. **Go to GitHub Repository** → **Settings** → **Secrets and variables** → **Actions**

2. **Click "New repository secret"**

3. **Add POSTMAN_API_KEY:**
   - Name: `POSTMAN_API_KEY`
   - Value: `[your Postman API key]`
   - Click **Add secret**

4. **Add POSTMAN_WORKSPACE_ID:**
   - Name: `POSTMAN_WORKSPACE_ID`
   - Value: `98b2cb78-5794-4900-a888-af1f64f29467`
   - Click **Add secret**

## Verify Setup

After configuring secrets, the workflow will automatically run on the next push to `main`.

You can also manually trigger it:
1. Go to **Actions** tab
2. Select **Publish Postman workspace** workflow
3. Click **Run workflow**

## Expected Workflow Execution

```
✅ Install Postman CLI
✅ Log in to Postman (using POSTMAN_API_KEY)
✅ Validate Trello collection (lint)
✅ Validate Wekan collection (lint)
✅ Import Trello collection to workspace 98b2cb78...
✅ Import Wekan collection to workspace 98b2cb78...
```

## Workspace Information

- **Workspace Name:** (from Postman)
- **Workspace ID:** `98b2cb78-5794-4900-a888-af1f64f29467`
- **Workspace URL:** https://go.postman.co/workspace/98b2cb78-5794-4900-a888-af1f64f29467

## Collections to be Imported

1. **Trello Board Server API**
   - File: `postman/collections/Trello Board Server API.yaml`
   - Endpoints: 16 (T1-T16)
   - Format: Postman Collection v3

2. **Wekan Board Server API**
   - File: `postman/collections/Wekan Board Server API.yaml`
   - Endpoints: 11 (W1-W11)
   - Format: Postman Collection v3
