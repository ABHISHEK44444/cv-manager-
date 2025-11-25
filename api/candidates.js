const { google } = require('googleapis');
const stream = require('stream');

// --- CONFIGURATION ---
// Ensure these ENV variables are set in Vercel
const SCOPES = ['https://www.googleapis.com/auth/drive'];
const FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID;
const DB_FILE_NAME = 'candidates_db.json';

// Authenticate with Google
const auth = new google.auth.GoogleAuth({
  credentials: {
    client_email: process.env.GOOGLE_CLIENT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  },
  scopes: SCOPES,
});

const drive = google.drive({ version: 'v3', auth });

// Helper: Find the DB file ID
async function getDbFileId() {
  const res = await drive.files.list({
    q: `name = '${DB_FILE_NAME}' and '${FOLDER_ID}' in parents and trashed = false`,
    fields: 'files(id)',
  });
  if (res.data.files.length > 0) return res.data.files[0].id;
  return null;
}

// Helper: Upload File buffer to Drive
async function uploadFileToDrive(buffer, mimeType, fileName) {
  const bufferStream = new stream.PassThrough();
  bufferStream.end(buffer);
  
  const fileMetadata = {
    name: fileName,
    parents: [FOLDER_ID],
  };
  
  const media = {
    mimeType: mimeType,
    body: bufferStream,
  };
  
  const file = await drive.files.create({
    resource: fileMetadata,
    media: media,
    fields: 'id, webContentLink, webViewLink',
  });
  
  // Make file readable by anyone with link (optional, or keep private if using service account proxy)
  // For this simple app, we rely on the webContentLink.
  // To make it strictly private, we'd need a proxy endpoint. 
  // For ease of use in this "minimal" app, we'll set permission to anyone with link or service account.
  // Actually, Service Account owns it. To view it in frontend, we need to make it public or stream it.
  // Making it reader/anyone is easiest for "minimal setup".
  await drive.permissions.create({
    fileId: file.data.id,
    requestBody: {
      role: 'reader',
      type: 'anyone',
    },
  });

  return file.data.webContentLink; // This link forces download/view
}

export default async function handler(req, res) {
  // CORS for Vercel
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    // GET: Read Database
    if (req.method === 'GET') {
      const dbId = await getDbFileId();
      if (!dbId) return res.status(200).json([]); // No DB yet

      const response = await drive.files.get({ fileId: dbId, alt: 'media' });
      return res.status(200).json(response.data);
    }

    // POST: Create Candidate (Upload File + Update DB)
    if (req.method === 'POST') {
      const candidate = req.body;
      let candidates = [];
      
      // 1. Get current DB
      const dbId = await getDbFileId();
      if (dbId) {
        const dbRes = await drive.files.get({ fileId: dbId, alt: 'media' });
        candidates = dbRes.data;
      }

      // 2. Upload PDF/Image if exists
      if (candidate.fileData) {
        const buffer = Buffer.from(candidate.fileData, 'base64');
        const publicUrl = await uploadFileToDrive(buffer, candidate.fileType, candidate.fileName);
        candidate.fileUrl = publicUrl;
        delete candidate.fileData; // Don't store base64 in JSON
      }

      // 3. Update DB Array
      // Check duplicates
      if (!candidates.some(c => c.fileName === candidate.fileName)) {
         candidates.unshift(candidate);
      } else {
         return res.status(409).json({error: "Candidate exists"});
      }

      // 4. Save DB back to Drive
      const dbBuffer = Buffer.from(JSON.stringify(candidates, null, 2));
      const dbStream = new stream.PassThrough();
      dbStream.end(dbBuffer);

      if (dbId) {
         await drive.files.update({
             fileId: dbId,
             media: { mimeType: 'application/json', body: dbStream }
         });
      } else {
         await drive.files.create({
             resource: { name: DB_FILE_NAME, parents: [FOLDER_ID] },
             media: { mimeType: 'application/json', body: dbStream }
         });
      }

      return res.status(200).json(candidate);
    }

  } catch (error) {
    console.error('Drive API Error:', error);
    return res.status(500).json({ error: error.message });
  }
}