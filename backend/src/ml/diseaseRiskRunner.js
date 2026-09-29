const { spawn } = require('child_process');
const path = require('path');

function runDiseaseRiskModel(data) {
  return new Promise((resolve, reject) => {
    const script = path.join(__dirname, 'disease-risk', 'predict_runner.py');
    const python = spawn(process.env.PYTHON_BIN || 'python', [script], { cwd: path.dirname(script) });
    let stdout = '';
    let stderr = '';
    python.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    python.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    python.on('error', reject);
    python.on('close', (code) => {
      if (code !== 0) return reject(new Error(stderr || 'Disease-risk ML process failed'));
      try {
        const result = JSON.parse(stdout);
        if (result.error) return reject(new Error(result.error));
        resolve(result);
      } catch (error) {
        reject(new Error(`Invalid JSON returned by disease-risk model: ${stdout || stderr}`));
      }
    });
    python.stdin.write(JSON.stringify(data || {}));
    python.stdin.end();
  });
}

module.exports = runDiseaseRiskModel;
