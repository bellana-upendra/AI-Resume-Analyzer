
const WEBHOOK_URL =
    "https://upendra4214.app.n8n.cloud/webhook/resume-analyzer";

const form = document.getElementById("analyzerForm");
const button = document.getElementById("analyzeBtn");
const statusText = document.getElementById("status");
const resultSection = document.getElementById("result");

function renderList(id, items, tagClass = "") {
    const container = document.getElementById(id);
    container.replaceChildren();

    const values = Array.isArray(items) ? items : [];

    if (values.length === 0) {
        const empty = document.createElement(
            tagClass ? "span" : "li"
        );
        empty.textContent = "None identified";
        container.appendChild(empty);
        return;
    }

    values.forEach(item => {
        const element = document.createElement(
            tagClass ? "span" : "li"
        );

        element.textContent = String(item);

        if (tagClass) {
            element.className = `tag ${tagClass}`;
        }

        container.appendChild(element);
    });
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const resume =
        document.getElementById("resume").value.trim();

    const jobDescription =
        document.getElementById("jobDescription").value.trim();

    if (!resume || !jobDescription) {
        statusText.textContent = "Enter both fields.";
        return;
    }

    button.disabled = true;
    button.textContent = "Analyzing...";
    statusText.textContent = "Processing your resume...";
    resultSection.hidden = true;

    try {
        const response = await fetch(WEBHOOK_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                resume,
                jobDescription
            })
        });

        console.log("HTTP Status:", response.status);

        const responseText = await response.text();

        console.log("Raw Webhook Response:", responseText);

        if (!response.ok) {
            throw new Error(
                `Webhook HTTP error: ${response.status} - ${responseText}`
            );
        }

        let data;

        try {
            data = JSON.parse(responseText);
        } catch {
            throw new Error("Webhook did not return valid JSON.");
        }

        console.log("Parsed Webhook Data:", data);

        // Support a nested output object if n8n returns one.
        if (data.output && typeof data.output === "object") {
            data = data.output;
        }

        if (data.success !== true && data.success !== "true") {
            throw new Error(
                data.message || data.error ||
                "The webhook response does not contain success: true."
            );
        }

        const score = Math.max(
            0,
            Math.min(100, Number(data.matchScore) || 0)
        );

        document.getElementById("score").textContent =
            `${score}%`;

        document.getElementById("progressFill").style.width =
            `${score}%`;

        renderList("matchingSkills", data.matchingSkills, "match");
        renderList("missingSkills", data.missingSkills, "missing");
        renderList("strengths", data.strengths);
        renderList("improvements", data.improvements);

        document.getElementById("summary").textContent =
            data.summary || "No summary available.";

        resultSection.hidden = false;
        statusText.textContent = "Analysis completed.";

    } catch (error) {
        console.error("Resume Analysis Error:", error);

        statusText.textContent = error.message;

    } finally {
        button.disabled = false;
        button.textContent = "Analyze Resume";
    }
});
