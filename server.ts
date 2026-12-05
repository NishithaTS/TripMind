import express from 'express';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TRIPMIND_DIR = path.resolve(__dirname, 'tripmind');

interface BridgeResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  error_type?: string;
}

function callPythonAgent<T = unknown>(payload: Record<string, unknown>): Promise<BridgeResponse<T>> {
  return new Promise((resolve, reject) => {
    const child = spawn('python3', ['-m', 'agent.bridge'], {
      cwd: TRIPMIND_DIR,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      reject(new Error(`Failed to start Python agent: ${err.message}`));
    });

    child.on('close', (code) => {
      if (!stdout.trim()) {
        reject(new Error(stderr.trim() || `Python bridge exited with code ${code}`));
        return;
      }
      try {
        const parsed = JSON.parse(stdout) as BridgeResponse<T>;
        resolve(parsed);
      } catch (parseErr) {
        reject(new Error(`Invalid JSON from Python bridge: ${(parseErr as Error).message}`));
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({limit: '4mb'}));

  app.get('/api/catalog', async (_req, res) => {
    try {
      const result = await callPythonAgent({action: 'catalog'});
      if (!result.ok) {
        res.status(400).json(result);
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.post('/api/plan', async (req, res) => {
    try {
      const result = await callPythonAgent({
        action: 'plan',
        params: req.body?.params ?? req.body ?? {},
        auto_optimize_budget: Boolean(req.body?.auto_optimize_budget),
      });
      if (!result.ok) {
        res.status(result.error_type === 'validation' ? 400 : 500).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.post('/api/optimize-budget', async (req, res) => {
    try {
      const result = await callPythonAgent({
        action: 'optimize_budget',
        trip_plan: req.body?.trip_plan,
      });
      if (!result.ok) {
        res.status(400).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.post('/api/reoptimize-route', async (req, res) => {
    try {
      const result = await callPythonAgent({
        action: 'reoptimize_route',
        trip_plan: req.body?.trip_plan,
      });
      if (!result.ok) {
        res.status(400).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.post('/api/remove-attraction', async (req, res) => {
    try {
      const result = await callPythonAgent({
        action: 'remove_attraction',
        trip_plan: req.body?.trip_plan,
        attraction_id: req.body?.attraction_id,
      });
      if (!result.ok) {
        res.status(400).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.post('/api/add-attraction', async (req, res) => {
    try {
      const result = await callPythonAgent({
        action: 'add_attraction',
        trip_plan: req.body?.trip_plan,
        attraction_id: req.body?.attraction_id,
      });
      if (!result.ok) {
        res.status(400).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const result = await callPythonAgent({
        action: 'chat',
        message: req.body?.message ?? '',
        trip_plan: req.body?.trip_plan ?? null,
      });
      if (!result.ok) {
        res.status(400).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.post('/api/export-csv', async (req, res) => {
    try {
      const result = await callPythonAgent<{csv: string}>({
        action: 'export_csv',
        trip_plan: req.body?.trip_plan,
      });
      if (!result.ok || !result.data) {
        res.status(400).json({error: result.error || 'Could not export CSV'});
        return;
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="tripmind_itinerary.csv"');
      res.send(result.data.csv);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.get('/api/download-report', (req, res) => {
    try {
      const reportPath = path.join(TRIPMIND_DIR, 'PROJECT_REPORT.md');
      if (!fs.existsSync(reportPath)) {
        res.status(404).json({error: 'Project report file not found.'});
        return;
      }
      const markdown = fs.readFileSync(reportPath, 'utf8');
      const format = String(req.query.format || 'doc').toLowerCase();

      if (format === 'md') {
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="TripMind_Project_Report.md"',
        );
        res.send(markdown);
        return;
      }

      const escapeHtml = (s: string) =>
        s
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');

      const formatInline = (line: string) =>
        escapeHtml(line)
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.+?)\*/g, '<em>$1</em>')
          .replace(/`([^`]+)`/g, '<code>$1</code>');

      const lines = markdown.split(/\r?\n/);
      const htmlParts: string[] = [];
      let inCode = false;
      let inList = false;
      let inTable = false;

      const closeBlocks = () => {
        if (inList) {
          htmlParts.push('</ul>');
          inList = false;
        }
        if (inTable) {
          htmlParts.push('</tbody></table>');
          inTable = false;
        }
      };

      for (const rawLine of lines) {
        if (rawLine.trim().startsWith('```')) {
          closeBlocks();
          if (!inCode) {
            htmlParts.push('<pre style="background:#f3efe7;padding:12px;border:1px solid #d6cfc2;font-family:Consolas,monospace;font-size:10pt;">');
            inCode = true;
          } else {
            htmlParts.push('</pre>');
            inCode = false;
          }
          continue;
        }
        if (inCode) {
          htmlParts.push(escapeHtml(rawLine) + '\n');
          continue;
        }
        const trimmed = rawLine.trim();
        if (!trimmed) {
          closeBlocks();
          continue;
        }
        if (trimmed === '---') {
          closeBlocks();
          htmlParts.push('<hr style="border:none;border-top:1px solid #d6cfc2;margin:16px 0;" />');
          continue;
        }
        if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
          if (inList) {
            htmlParts.push('</ul>');
            inList = false;
          }
          const cells = trimmed
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim());
          if (cells.every((c) => /^:?-{2,}:?$/.test(c))) {
            continue;
          }
          if (!inTable) {
            htmlParts.push(
              '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;margin:10px 0;font-size:10.5pt;"><thead><tr>' +
                cells.map((c) => `<th style="background:#f3efe7;text-align:left;">${formatInline(c)}</th>`).join('') +
                '</tr></thead><tbody>',
            );
            inTable = true;
          } else {
            htmlParts.push('<tr>' + cells.map((c) => `<td>${formatInline(c)}</td>`).join('') + '</tr>');
          }
          continue;
        }
        if (inTable) {
          htmlParts.push('</tbody></table>');
          inTable = false;
        }
        if (trimmed.startsWith('### ')) {
          closeBlocks();
          htmlParts.push(`<h3>${formatInline(trimmed.slice(4))}</h3>`);
        } else if (trimmed.startsWith('## ')) {
          closeBlocks();
          htmlParts.push(`<h2 style="color:#101828;border-bottom:1px solid #e5dfd3;padding-bottom:4px;margin-top:20px;">${formatInline(trimmed.slice(3))}</h2>`);
        } else if (trimmed.startsWith('# ')) {
          closeBlocks();
          htmlParts.push(`<h1 style="color:#101828;margin-bottom:4px;">${formatInline(trimmed.slice(2))}</h1>`);
        } else if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
          if (!inList) {
            htmlParts.push('<ul>');
            inList = true;
          }
          const content = trimmed.replace(/^([-*]|\d+\.)\s+/, '');
          htmlParts.push(`<li style="margin-bottom:4px;">${formatInline(content)}</li>`);
        } else if (trimmed.startsWith('> ')) {
          closeBlocks();
          htmlParts.push(`<blockquote style="margin:8px 0;padding:8px 12px;background:#f8f9fc;border:1px solid #e4e7ec;">${formatInline(trimmed.slice(2))}</blockquote>`);
        } else {
          closeBlocks();
          htmlParts.push(`<p style="line-height:1.55;">${formatInline(trimmed)}</p>`);
        }
      }
      closeBlocks();

      const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="en">
<head>
<meta charset="utf-8" />
<title>TripMind Project Report</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; color: #1c1917; max-width: 820px; margin: 32px auto; font-size: 11pt; }
  code { font-family: Consolas, monospace; background: #f3efe7; padding: 1px 4px; }
</style>
</head>
<body>
${htmlParts.join('\n')}
</body>
</html>`;

      res.setHeader('Content-Type', 'application/msword; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="TripMind_Project_Report.doc"',
      );
      res.send(docHtml);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.get('/api/trips', async (_req, res) => {
    try {
      const result = await callPythonAgent({action: 'list_trips'});
      if (!result.ok) {
        res.status(500).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.post('/api/trips', async (req, res) => {
    try {
      const result = await callPythonAgent({
        action: 'save_trip',
        trip_plan: req.body?.trip_plan,
        trip_id: req.body?.trip_id,
        title: req.body?.title,
      });
      if (!result.ok) {
        res.status(400).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.get('/api/trips/:id', async (req, res) => {
    try {
      const result = await callPythonAgent({
        action: 'get_trip',
        trip_id: req.params.id,
      });
      if (!result.ok) {
        res.status(404).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  app.delete('/api/trips/:id', async (req, res) => {
    try {
      const result = await callPythonAgent({
        action: 'delete_trip',
        trip_id: req.params.id,
      });
      if (!result.ok) {
        res.status(400).json({error: result.error});
        return;
      }
      res.json(result.data);
    } catch (err) {
      res.status(500).json({error: (err as Error).message});
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TripMind server running on http://localhost:${PORT}`);
  });
}

startServer();
