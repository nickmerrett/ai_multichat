# AI MultiChat - Docker Deployment Guide 🐳

This guide covers how to deploy AI MultiChat using Docker for easy, consistent deployment across different environments.

## Quick Start 🚀

### Option 1: Interactive Setup (Recommended)
```bash
./docker-run.sh run
```
This will:
- Build the Docker image
- Prompt for API keys interactively
- Start the container with your configuration
- Make the app available at http://localhost:3000

### Option 2: Docker Compose
```bash
./docker-run.sh compose
```
Uses docker-compose for more advanced deployments with persistent volumes and easy configuration management.

### Option 3: Manual Docker Commands
```bash
# Build image
docker build -t ai-multichat .

# Run with API keys
docker run -d \
  --name ai-multichat \
  -p 3000:3000 \
  -e ANTHROPIC_API_KEY="your_key" \
  -e OPENAI_API_KEY="your_key" \
  -e GOOGLE_API_KEY="your_key" \
  -v $(pwd)/data:/app/data \
  ai-multichat
```

## Docker Management Script 🛠️

The `docker-run.sh` script provides easy container management:

```bash
# Available commands
./docker-run.sh build      # Build the Docker image
./docker-run.sh run        # Interactive setup and run
./docker-run.sh start      # Start existing container
./docker-run.sh stop       # Stop running container
./docker-run.sh restart    # Restart container
./docker-run.sh logs       # View container logs
./docker-run.sh shell      # Open shell in container
./docker-run.sh status     # Show container status
./docker-run.sh clean      # Remove container and image
./docker-run.sh compose    # Use docker-compose
./docker-run.sh help       # Show help
```

## Configuration 📋

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Server port (default: 3000) | No |
| `NODE_ENV` | Environment (development/production) | No |
| `ANTHROPIC_API_KEY` | Claude API key | No* |
| `OPENAI_API_KEY` | ChatGPT API key | No* |
| `GOOGLE_API_KEY` | Gemini API key | No* |

*At least one API key is recommended for full functionality. Without API keys, the app runs with mock providers for testing.

### Using .env File

Create a `.env` file for docker-compose:
```bash
# Copy example file
cp .env.example .env

# Edit with your API keys
ANTHROPIC_API_KEY=your_anthropic_key
OPENAI_API_KEY=your_openai_key
GOOGLE_API_KEY=your_google_key
PORT=3000
```

## Volume Mounts 💾

The container uses these volume mounts:
- `./data:/app/data` - Persistent conversation storage

Make sure to create the data directory:
```bash
mkdir -p ./data/conversations
```

## Docker Compose Features 🔧

The `docker-compose.yml` includes:
- **Health checks** - Automatic container health monitoring
- **Restart policies** - Automatic restart on failure
- **Volume persistence** - Conversation data survives container restarts
- **Environment file support** - Easy configuration via .env
- **Traefik labels** - Ready for reverse proxy setup
- **Network isolation** - Dedicated network for security

### Production Deployment

For production, uncomment the Traefik service in `docker-compose.yml`:
```yaml
services:
  traefik:
    image: traefik:v2.9
    # ... configuration
```

This provides:
- SSL termination
- Load balancing
- Automatic service discovery
- Domain routing

## Health Monitoring 🏥

The container includes built-in health checks:
```bash
# Check container health
docker inspect ai-multichat | grep -A 20 Health

# View health check logs
docker inspect ai-multichat | jq '.[0].State.Health'
```

Health check endpoint: `http://localhost:3000/health`

## Troubleshooting 🔍

### Common Issues

**Container won't start:**
```bash
# Check logs
./docker-run.sh logs

# Check if port is already in use
lsof -i :3000
```

**API key issues:**
```bash
# Run with debug logging
docker run -e NODE_ENV=development ai-multichat

# Check environment variables
docker exec ai-multichat env | grep API
```

**Permission issues:**
```bash
# Fix data directory permissions
sudo chown -R $(id -u):$(id -g) ./data
chmod -R 755 ./data
```

**Build failures:**
```bash
# Clean build cache
docker system prune -a

# Rebuild from scratch
./docker-run.sh clean
./docker-run.sh build
```

### Development Mode

For development with hot reload:
```bash
# Mount source code for live editing
docker run -d \
  --name ai-multichat-dev \
  -p 3000:3000 \
  -v $(pwd)/src:/app/src \
  -v $(pwd)/public:/app/public \
  -e NODE_ENV=development \
  ai-multichat npm run dev
```

## Security Considerations 🔒

1. **Non-root user**: Container runs as non-root user (appuser)
2. **API key security**: Never commit API keys to version control
3. **Network isolation**: Use Docker networks for multi-container setups
4. **Resource limits**: Consider adding memory/CPU limits in production
5. **Regular updates**: Keep base image updated for security patches

### Production Security

Add resource limits to docker-compose.yml:
```yaml
services:
  ai-multichat:
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
        reservations:
          memory: 256M
          cpus: '0.25'
```

## Monitoring & Logging 📊

### Log Management
```bash
# View real-time logs
./docker-run.sh logs

# Export logs
docker logs ai-multichat > multichat.log 2>&1
```

### Container Stats
```bash
# Real-time resource usage
docker stats ai-multichat

# Container information
docker inspect ai-multichat
```

## Backup & Recovery 💾

### Backup conversation data:
```bash
# Create backup
tar -czf multichat-backup-$(date +%Y%m%d).tar.gz data/

# Restore backup
tar -xzf multichat-backup-20231201.tar.gz
```

### Container backup:
```bash
# Export container
docker export ai-multichat > ai-multichat-container.tar

# Save image
docker save ai-multichat > ai-multichat-image.tar
```

---

This Docker setup provides a production-ready deployment of AI MultiChat with proper security, monitoring, and management capabilities. 🚀