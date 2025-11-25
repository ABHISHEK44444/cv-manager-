
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = 3001;
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'candidates.json');

// Ensure directories exist
fs.ensureDirSync(UPLOADS_DIR);
if (!fs.existsSync(DB_FILE)) {
    fs.writeJsonSync(DB_FILE, []);
}

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' })); // Increase limit for Base64 PDF uploads
app.use('/uploads', express.static(UPLOADS_DIR));

// --- ROUTES ---

// Get all candidates
app.get('/api/candidates', async (req, res) => {
    try {
        const candidates = await fs.readJson(DB_FILE);
        res.json(candidates);
    } catch (error) {
        res.status(500).json({ error: 'Failed to read database' });
    }
});

// Save a candidate
app.post('/api/candidates', async (req, res) => {
    try {
        const newCandidate = req.body;
        let candidates = await fs.readJson(DB_FILE);

        // Check for duplicates
        const exists = candidates.some(c => 
            (c.email && c.email === newCandidate.email) || 
            (c.fileName === newCandidate.fileName)
        );

        if (exists) {
            return res.status(409).json({ error: 'Candidate already exists' });
        }

        // Handle File Storage (Move from Base64 to File System)
        if (newCandidate.fileData) {
            const buffer = Buffer.from(newCandidate.fileData, 'base64');
            const safeFileName = `${Date.now()}_${newCandidate.fileName.replace(/[^a-z0-9.]/gi, '_')}`;
            const filePath = path.join(UPLOADS_DIR, safeFileName);
            
            await fs.writeFile(filePath, buffer);
            
            // Update candidate: Remove heavy base64, add file URL
            newCandidate.fileUrl = `http://localhost:${PORT}/uploads/${safeFileName}`;
            delete newCandidate.fileData; // Don't store base64 in JSON
        }

        candidates = [newCandidate, ...candidates];
        await fs.writeJson(DB_FILE, candidates, { spaces: 2 });

        res.status(201).json(newCandidate);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to save candidate' });
    }
});

// Delete a candidate
app.delete('/api/candidates/:id', async (req, res) => {
    try {
        const { id } = req.params;
        let candidates = await fs.readJson(DB_FILE);
        
        const candidateToDelete = candidates.find(c => c.id === id);
        
        // Try to delete the physical file if it exists
        if (candidateToDelete && candidateToDelete.fileUrl) {
            const fileName = candidateToDelete.fileUrl.split('/').pop();
            const filePath = path.join(UPLOADS_DIR, fileName);
            if (await fs.pathExists(filePath)) {
                await fs.remove(filePath);
            }
        }

        candidates = candidates.filter(c => c.id !== id);
        await fs.writeJson(DB_FILE, candidates, { spaces: 2 });

        res.json(candidates);
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete candidate' });
    }
});

// Update a candidate (e.g. shortlist)
app.patch('/api/candidates/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        let candidates = await fs.readJson(DB_FILE);
        
        candidates = candidates.map(c => c.id === id ? { ...c, ...updates } : c);
        await fs.writeJson(DB_FILE, candidates, { spaces: 2 });

        res.json(candidates);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update candidate' });
    }
});

app.listen(PORT, () => {
    console.log(`✅ Local CV Manager Server running at http://localhost:${PORT}`);
    console.log(`📂 Files will be saved to: ${UPLOADS_DIR}`);
});
