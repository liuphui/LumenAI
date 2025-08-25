# LumenAIServer

A mental health specialist AI server that provides daily mood analysis, psychological insights, and well-being tips.

## Setup Instructions

### Prerequisites

- Python 3.8 or higher
- pip (Python package installer)

### Installation

1. Clone the repository:

```bash
git clone [repository-url]
cd LumenAIServer
```

2. Create a virtual environment:

#### Windows

```bash
python -m venv venv
.\venv\Scripts\activate
```

#### macOS/Linux

```bash
python3 -m venv venv
source venv/bin/activate
```

3. Install dependencies:
   A FastAPI-based AI Entry Management API that provides endpoints for managing AI entries, processing jobs, and generating summaries using Firebase Firestore as the database.

## Features

- **Entry Management**: Create and retrieve AI entries with timestamps
- **Job Processing**: Start and monitor processing jobs
- **Summary Generation**: Generate and retrieve summaries with mood analysis
- **Health Monitoring**: Built-in health check endpoint
- **CORS Support**: Cross-origin resource sharing enabled
- **Request Logging**: Automatic logging of API requests and responses

## Prerequisites

Before running the application, ensure you have the following installed:

- Python 3.7 or higher
- pip (Python package installer)
- A Firebase project with Firestore enabled

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd LumenAIServer
```

### 2. Create a Virtual Environment (Recommended)

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### Configuration

1. Create a `.env` file in the root directory:

```bash
OPENAI_API_KEY=your-api-key-here
```

2. Replace `your-api-key-here` with your actual OpenAI API key.

3. Place your `firebase.json` file in the root directory of the project. This file contains your Firebase service account credentials and is required for database integration. The server will look for this file during startup to initialize the Firestore connection. The file is already listed in .gitignore to ensure your credentials remain secure.

Note: If you don't have a firebase.json file, you can get it from your Firebase Console:

- Go to Project Settings > Service Accounts
- Click "Generate New Private Key"
- Rename the downloaded file to `firebase.json`

### Running the Server

1. Ensure your virtual environment is activated
2. Start the server:

```bash
python -m uvicorn src.app.main:app --reload
```

The server will start at `http://localhost:8000`

### API Documentation

Once the server is running, you can access:

- API documentation: `http://localhost:8000/docs`
- Alternative API documentation: `http://localhost:8000/redoc`

## Features

- Daily mood analysis based on user stories
- Professional psychological insights
- Personalized well-being tips and strategies
- RESTful API for easy integration

## API Usage

Send a POST request to `/openai/completion` with your daily story:

```bash
curl -X POST "http://localhost:8000/openai/completion" \
     -H "Content-Type: application/json" \
     -d '{"prompt": "Your daily story here"}'
```

The response will include:

- Mood analysis
- Psychological insights
- Actionable well-being tips

## Dependencies

- FastAPI - Web framework
- Uvicorn - ASGI server
- python-dotenv - Environment variable management
- OpenAI - AI model integration
- Firebase Admin - Database integration (optional)
- Pydantic - Data validation

### 4. Firebase Configuration

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Firestore in your Firebase project
3. Generate a service account key:
   - Go to Project Settings > Service Accounts
   - Click "Generate new private key"
   - Download the JSON file
4. Rename the downloaded file to `firebase.json` and place it in the project root directory

**Important**: The `firebase.json` file contains sensitive credentials and should never be committed to version control. It's already included in `.gitignore`.

### 5. Directory Structure

Your project should look like this:

```
LumenAIServer/
├── firebase.json          # Your Firebase service account key (not in repo)
├── requirements.txt       # Python dependencies
├── README.md             # This file
├── .gitignore            # Git ignore rules
├── test_firestore.py     # Firestore connection test
└── src/
    └── app/
        ├── main.py                    # FastAPI application entry point
        ├── firestore_db.py           # Firestore initialization
        ├── api/
        │   └── endpoints/
        │       └── router.py         # API routes
        ├── models/
        │   ├── models.py             # Data models
        │   └── firestore_models.py   # Firestore-specific models
        ├── schemas/
        │   └── schemas.py            # Pydantic schemas
        └── services/
            ├── firestore_service.py  # Firestore service layer
            └── job_service.py        # Job processing service
```

## Running the Application

### Method 1: Using the Main Script

```bash
python src/app/main.py
```

### Method 2: Using Uvicorn Directly

```bash
uvicorn src.app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Method 3: Development Mode with Auto-reload

```bash
uvicorn src.app.main:app --reload
```

The API will be available at:

- **Local**: http://localhost:8000
- **Network**: http://0.0.0.0:8000 (accessible from other devices on your network)

## API Documentation

Once the server is running, you can access:

- **Interactive API Documentation (Swagger UI)**: http://localhost:8000/docs
- **Alternative API Documentation (ReDoc)**: http://localhost:8000/redoc
- **OpenAPI JSON Schema**: http://localhost:8000/openapi.json

## Available Endpoints

### Health Check

- **GET** `/health` - Check if the server is running

### Entries

- **GET** `/entries` - Retrieve all entries
- **POST** `/new_entry` - Create a new entry

### Jobs

- **POST** `/start_job` - Start a new processing job
- **GET** `/get_job?job_id={id}` - Get job status and results

### Summaries

- **GET** `/summaries` - Retrieve all summaries

## Testing the Installation

### 1. Test Firestore Connection

```bash
python test_firestore.py
```

### 2. Test API Health

Once the server is running, test the health endpoint:

```bash
curl http://localhost:8000/health
```

Expected response:

```json
{
  "status": "healthy"
}
```

### 3. Test API Endpoints

You can test the API using the interactive documentation at http://localhost:8000/docs or use curl commands:

```bash
# Get all entries
curl http://localhost:8000/entries

# Create a new entry
curl -X POST http://localhost:8000/new_entry \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Test entry",
    "timestamp": "2023-01-01T00:00:00Z",
    "uid": "test-user-123"
  }'

# Start a job
curl -X POST http://localhost:8000/start_job

# Get summaries
curl http://localhost:8000/summaries
```

## Development

### Project Structure

- **`src/app/main.py`**: FastAPI application setup and configuration
- **`src/app/api/endpoints/router.py`**: API route definitions
- **`src/app/services/`**: Business logic and service layer
- **`src/app/models/`**: Data models and Firestore models
- **`src/app/schemas/`**: Pydantic schemas for request/response validation

### Adding New Features

1. Define new Pydantic schemas in `src/app/schemas/schemas.py`
2. Add business logic to appropriate service files in `src/app/services/`
3. Create new API endpoints in `src/app/api/endpoints/router.py`
4. Update models if needed in `src/app/models/`

### Environment Variables

The application can be configured using environment variables. Create a `.env` file in the project root if needed.

## Troubleshooting

### Common Issues

1. **Firebase Connection Error**: Ensure `firebase.json` is in the project root and contains valid service account credentials
2. **Port Already in Use**: Change the port using `--port` flag: `uvicorn src.app.main:app --port 8001`
3. **Module Import Errors**: Ensure you're running from the project root directory
4. **Permission Errors**: Make sure your Firebase service account has the necessary permissions for Firestore

### Logs

The application includes request logging middleware that will output:

- HTTP method and path for each request
- Query parameters (if any)
- Request body (if any)
- Response status code

Check the console output for detailed request/response information.

## Production Deployment

For production deployment, consider:

1. Using a production WSGI server like Gunicorn with Uvicorn workers
2. Setting up environment-specific configuration
3. Implementing proper logging
4. Setting up monitoring and health checks
5. Configuring CORS for specific origins instead of allowing all

Example production command:

```bash
gunicorn src.app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

## License

[Add your license information here]

## Contributing

[Add contributing guidelines here]

## deploy

`gcloud run deploy lumenaiserver --source . --allow-unauthenticated --region europe-north1`
