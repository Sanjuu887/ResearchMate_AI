# ResearchMate AI

An AI-powered research assistant that searches the web, analyzes information, and generates clear research reports with source citations.

[Live Demo](https://researchmate-ai-i9s5.onrender.com) | [GitHub Repository](https://github.com/Sanjuu887/ResearchMate_AI)

## About the Project

ResearchMate AI helps users research topics without manually visiting multiple websites and collecting information.

Enter a question, choose a research mode, and the system searches relevant web sources, processes the information, and generates an answer with references.

It is built using Gemini, Tavily Search, Python, and a modern React frontend.

## Features

- Three research modes for different levels of research.
- AI-powered question understanding and research planning.
- Web search using Tavily.
- Automatic webpage content extraction.
- Source organization and duplicate detection.
- Research gap detection in Deep Research.
- Evidence-based answers with source citations.
- Live research progress updates.
- Download reports in PDF, Markdown, and JSON.
- MCP tools through FastMCP.

## Research Modes

### 1. Quick Answer

For simple and direct questions.

- Fast web search.
- Short, clear answers.
- Essential source citations.
- Minimal unnecessary processing.

### 2. Standard Research

For questions that need more explanation and supporting information.

- Breaks questions into relevant sub-questions.
- Searches multiple useful sources.
- Extracts and organizes information.
- Generates structured answers with citations.

### 3. Deep Research

For complex topics that require more detailed investigation.

- Creates a research plan.
- Generates targeted search queries.
- Collects and analyzes webpage content.
- Identifies missing information.
- Performs additional searches when needed.
- Generates detailed, evidence-based reports.

## How It Works

ResearchMate AI follows a structured research workflow:

1. **Question Understanding** – Understands the user's research question.
2. **Research Planning** – Creates relevant sub-questions and search queries when needed.
3. **Web Search** – Finds relevant information using Tavily.
4. **Content Extraction** – Retrieves and extracts useful webpage content.
5. **Information Processing** – Organizes the collected information into topics.
6. **Evidence Evaluation** – Checks source relevance, coverage and potential conflicts.
7. **Additional Research** – Deep Research searches for missing information when necessary.
8. **Answer Generation** – Gemini generates a clear answer using the collected evidence.
9. **Report Export** – Allows users to download the results in different formats.

## Technology Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- Framer Motion

### Backend

- Python
- FastAPI
- Pydantic
- Uvicorn

### AI and Research

- Google Gemini API
- Tavily Search API
- FastMCP
- HTTPX
- BeautifulSoup
- TF-IDF and K-Means

### Report Generation

- ReportLab
- Markdown
- JSON

## Project Architecture

The application uses a React frontend connected to a Python FastAPI backend.

The backend manages research execution, communicates with Gemini and Tavily, processes collected information, and generates reports.

FastMCP separately exposes research tools for compatible MCP clients.

Research Flow:

```text
User Question
      |
      v
React Frontend
      |
      v
FastAPI Backend
      |
      v
Research Engine
      |
      +------ Gemini API
      |
      +------ Tavily Search
      |
      +------ Webpage Extraction
      |
      +------ Evidence Evaluation
      |
      v
Research Report
      |
      v
PDF / Markdown / JSON
```

## Getting Started

### Requirements

- Python 3.11 or later
- Node.js 20 or later
- npm
- Gemini API key
- Tavily API key

### 1. Clone the Repository

```bash
git clone https://github.com/Sanjuu887/ResearchMate_AI.git
cd ResearchMate_AI
```

### 2. Create a Python Environment

Windows:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### 3. Install Dependencies

```bash
python -m pip install -r requirements.txt
npm install --prefix frontend
```

### 4. Configure API Keys

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

Add your API credentials to `.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_available_gemini_model
GEMINI_FALLBACK_MODEL=
TAVILY_API_KEY=your_tavily_api_key
GEMINI_REQUEST_TIMEOUT_SECONDS=25
GEMINI_MAX_RETRIES=2
```

Use model IDs available to your Gemini API key. The fallback model is optional.

Never upload your API keys to GitHub.

### 5. Run the Application

Start the backend:

```bash
python -m uvicorn backend.api.main:app --reload --port 8000
```

Open another terminal and start the frontend:

```bash
npm run dev --prefix frontend
```

Open:

http://localhost:5173

## Deployment

ResearchMate AI is deployed using Render.

Live Application:
https://researchmate-ai-i9s5.onrender.com

The application uses a Docker-based deployment with the React frontend and FastAPI backend served together.

Configure the required API keys in the Render environment settings before deployment.

## Testing

Run the Python tests:

```bash
python -m unittest discover -s tests -v
```

Build the frontend:

```bash
npm run build --prefix frontend
```

The automated tests use mocked API responses where appropriate, avoiding unnecessary paid API usage.

## Future Improvements

- Better research source evaluation.
- Improved research report customization.
- Persistent research history.
- Support for more research workflows.
