const { google } = require('googleapis');
const stream = require('stream');

const SCOPES = ['https://www.googleapis.com/auth/drive'];
const FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID;
const DB_FILE_NAME = 'candidates_db.json';

const auth = new google.auth.GoogleAuth({
  credentials: {
    client_email: process.env.GOOGLE_CLIENT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  },
  scopes: SCOPES,
});

const drive = google.drive({ version: 'v3', auth });

async function getDbFileId() {
  const res = await drive.files.list({
    q: `name = '${DB_FILE_NAME}' and '${FOLDER_ID}' in parents`,
    fields: 'files(id)',
  });
  return res.data.files.length > 0 ? res.data.files[0].id : null;
}

async function saveDb(candidates, dbId) {
    const dbBuffer = Buffer.from(JSON.stringify(candidates, null, 2));
    const dbStream = new stream.PassThrough();
    dbStream.end(dbBuffer);
    await drive.files.update({
        fileId: dbId,
        media: { mimeType: 'application/json', body: dbStream }
    });
}

export default async function handler(req, res) {
  const { id } = req.query;
  
  // CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'DELETE,PATCH,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const dbId = await getDbFileId();
    if (!dbId) return res.status(404).json({ error: "Database not found" });
    
    const dbRes = await drive.files.get({ fileId: dbId, alt: 'media' });
    let candidates = dbRes.data;

    if (req.method === 'DELETE') {
        candidates = candidates.filter(c => c.id !== id);
        await saveDb(candidates, dbId);
        return res.status(200).json({ success: true });
    }

    if (req.method === 'PATCH') {
        const updates = req.body;
        candidates = candidates.map(c => c.id === id ? { ...c, ...updates } : c);
        await saveDb(candidates, dbId);
        return res.status(200).json({ success: true });
    }

  } catch (error) {
      return res.status(500).json({ error: error.message });
  }
}