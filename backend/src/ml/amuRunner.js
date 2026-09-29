const { spawn } = require("child_process");
const path = require("path");

function runAMUModel(data) {
    return new Promise((resolve, reject) => {

        const pythonScript = path.join(
            __dirname,
            "amu",
            "predict_runner.py"
        );

        const python = spawn("python", [pythonScript]);

        let output = "";
        let errorOutput = "";

        python.stdout.on("data", (chunk) => {
            output += chunk.toString();
        });

        python.stderr.on("data", (chunk) => {
            errorOutput += chunk.toString();
        });

        python.on("error", (error) => {
            reject(error);
        });

        python.on("close", (code) => {

            if (code !== 0) {
                reject(
                    new Error(
                        errorOutput || "Python AMU model failed"
                    )
                );
                return;
            }

            try {
                const result = JSON.parse(output);
                const versionMatch = errorOutput.match(/from version ([0-9]+(?:\.[0-9]+)*) when using version ([0-9]+(?:\.[0-9]+)*)/i);
                if (errorOutput.includes("InconsistentVersionWarning")) {
                    result.runtimeCompatibility = {
                        status: "WARNING",
                        artifactSklearnVersion: versionMatch?.[1] || "unknown",
                        runtimeSklearnVersion: versionMatch?.[2] || "unknown",
                        message: "The AMU model artifact was serialized with a different scikit-learn version than the active runtime. Inference completed, but production compatibility must be revalidated.",
                    };
                }
                resolve(result);
            } catch (error) {
                reject(
                    new Error(
                        "Invalid JSON returned by AMU model: " +
                        output
                    )
                );
            }
        });

        python.stdin.write(JSON.stringify(data));
        python.stdin.end();
    });
}

module.exports = runAMUModel;