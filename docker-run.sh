#!/bin/bash

# AI MultiChat Docker Management Script
# Usage: ./docker-run.sh [command]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
IMAGE_NAME="ai-multichat"
CONTAINER_NAME="ai-multichat"
PORT="3000"

# Functions
print_help() {
    echo -e "${BLUE}AI MultiChat Docker Management${NC}"
    echo
    echo "Usage: $0 [command]"
    echo
    echo "Commands:"
    echo -e "  ${GREEN}build${NC}     - Build the Docker image"
    echo -e "  ${GREEN}run${NC}       - Run the container interactively (with API key prompts)"
    echo -e "  ${GREEN}start${NC}     - Start the container in background"
    echo -e "  ${GREEN}stop${NC}      - Stop the running container"
    echo -e "  ${GREEN}restart${NC}   - Restart the container"
    echo -e "  ${GREEN}logs${NC}      - Show container logs"
    echo -e "  ${GREEN}shell${NC}     - Open shell in running container"
    echo -e "  ${GREEN}clean${NC}     - Remove container and image"
    echo -e "  ${GREEN}status${NC}    - Show container status"
    echo -e "  ${GREEN}compose${NC}   - Run with docker-compose"
    echo -e "  ${GREEN}help${NC}      - Show this help message"
    echo
    echo "Examples:"
    echo "  $0 build          # Build the image"
    echo "  $0 run            # Run with interactive setup"
    echo "  $0 compose        # Run with docker-compose"
    echo
}

check_docker() {
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}Error: Docker is not installed or not in PATH${NC}"
        exit 1
    fi
}

build_image() {
    echo -e "${BLUE}Building AI MultiChat Docker image...${NC}"
    docker build -t $IMAGE_NAME .
    echo -e "${GREEN}Build completed successfully!${NC}"
}

get_api_keys() {
    echo -e "${BLUE}AI MultiChat Setup${NC}"
    echo "Enter your AI provider API keys (optional - press Enter to skip):"
    echo
    
    read -p "Anthropic API Key (for Claude): " ANTHROPIC_API_KEY
    read -p "OpenAI API Key (for ChatGPT): " OPENAI_API_KEY
    read -p "Google API Key (for Gemini): " GOOGLE_API_KEY
    
    echo
    if [[ -z "$ANTHROPIC_API_KEY" && -z "$OPENAI_API_KEY" && -z "$GOOGLE_API_KEY" ]]; then
        echo -e "${YELLOW}No API keys provided - running with mock providers only${NC}"
    else
        echo -e "${GREEN}API keys configured successfully${NC}"
    fi
    echo
}

run_container() {
    # Check if container exists and stop it
    if docker ps -a --format "table {{.Names}}" | grep -q "^${CONTAINER_NAME}$"; then
        echo -e "${YELLOW}Stopping existing container...${NC}"
        docker stop $CONTAINER_NAME || true
        docker rm $CONTAINER_NAME || true
    fi
    
    # Get API keys interactively
    get_api_keys
    
    # Prepare environment variables
    ENV_VARS=""
    if [[ -n "$ANTHROPIC_API_KEY" ]]; then
        ENV_VARS="$ENV_VARS -e ANTHROPIC_API_KEY=$ANTHROPIC_API_KEY"
    fi
    if [[ -n "$OPENAI_API_KEY" ]]; then
        ENV_VARS="$ENV_VARS -e OPENAI_API_KEY=$OPENAI_API_KEY"
    fi
    if [[ -n "$GOOGLE_API_KEY" ]]; then
        ENV_VARS="$ENV_VARS -e GOOGLE_API_KEY=$GOOGLE_API_KEY"
    fi
    
    echo -e "${BLUE}Starting AI MultiChat container...${NC}"
    
    # Create data directory if it doesn't exist
    mkdir -p ./data/conversations
    
    # Run container
    docker run -d \
        --name $CONTAINER_NAME \
        -p $PORT:3000 \
        -v "$(pwd)/data:/app/data" \
        $ENV_VARS \
        $IMAGE_NAME
    
    echo -e "${GREEN}Container started successfully!${NC}"
    echo -e "${BLUE}Access the application at: http://localhost:$PORT${NC}"
    echo
    echo -e "${YELLOW}Run '$0 logs' to see application logs${NC}"
    echo -e "${YELLOW}Run '$0 stop' to stop the container${NC}"
}

start_container() {
    if docker ps --format "table {{.Names}}" | grep -q "^${CONTAINER_NAME}$"; then
        echo -e "${YELLOW}Container is already running${NC}"
        return
    fi
    
    if docker ps -a --format "table {{.Names}}" | grep -q "^${CONTAINER_NAME}$"; then
        echo -e "${BLUE}Starting existing container...${NC}"
        docker start $CONTAINER_NAME
    else
        echo -e "${RED}Container does not exist. Use '$0 run' to create and start it.${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}Container started!${NC}"
    echo -e "${BLUE}Access the application at: http://localhost:$PORT${NC}"
}

stop_container() {
    if docker ps --format "table {{.Names}}" | grep -q "^${CONTAINER_NAME}$"; then
        echo -e "${BLUE}Stopping container...${NC}"
        docker stop $CONTAINER_NAME
        echo -e "${GREEN}Container stopped${NC}"
    else
        echo -e "${YELLOW}Container is not running${NC}"
    fi
}

restart_container() {
    stop_container
    sleep 2
    start_container
}

show_logs() {
    echo -e "${BLUE}Container logs (press Ctrl+C to exit):${NC}"
    docker logs -f $CONTAINER_NAME 2>/dev/null || echo -e "${RED}Container not found${NC}"
}

open_shell() {
    if docker ps --format "table {{.Names}}" | grep -q "^${CONTAINER_NAME}$"; then
        echo -e "${BLUE}Opening shell in container...${NC}"
        docker exec -it $CONTAINER_NAME /bin/sh
    else
        echo -e "${RED}Container is not running${NC}"
        exit 1
    fi
}

clean_up() {
    echo -e "${BLUE}Cleaning up AI MultiChat Docker resources...${NC}"
    
    # Stop and remove container
    if docker ps -a --format "table {{.Names}}" | grep -q "^${CONTAINER_NAME}$"; then
        docker stop $CONTAINER_NAME || true
        docker rm $CONTAINER_NAME || true
        echo -e "${GREEN}Container removed${NC}"
    fi
    
    # Remove image
    if docker images --format "table {{.Repository}}" | grep -q "^${IMAGE_NAME}$"; then
        docker rmi $IMAGE_NAME || true
        echo -e "${GREEN}Image removed${NC}"
    fi
    
    echo -e "${GREEN}Cleanup completed${NC}"
}

show_status() {
    echo -e "${BLUE}AI MultiChat Container Status:${NC}"
    echo
    
    if docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -q "^${CONTAINER_NAME}"; then
        echo -e "${GREEN}Status: Running${NC}"
        docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | head -n 1
        docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep "^${CONTAINER_NAME}"
        echo
        echo -e "${BLUE}Access URL: http://localhost:$PORT${NC}"
    elif docker ps -a --format "table {{.Names}}" | grep -q "^${CONTAINER_NAME}$"; then
        echo -e "${YELLOW}Status: Stopped${NC}"
        echo -e "Use '$0 start' to start the container"
    else
        echo -e "${RED}Status: Not created${NC}"
        echo -e "Use '$0 run' to create and start the container"
    fi
}

run_compose() {
    echo -e "${BLUE}Starting AI MultiChat with docker-compose...${NC}"
    
    # Check if .env file exists, if not create one from example
    if [[ ! -f .env ]]; then
        if [[ -f .env.example ]]; then
            cp .env.example .env
            echo -e "${YELLOW}Created .env file from .env.example${NC}"
            echo -e "${YELLOW}Please edit .env file with your API keys before running again${NC}"
            exit 0
        fi
    fi
    
    # Create data directory
    mkdir -p ./data/conversations
    
    # Run with docker-compose
    docker-compose up -d
    
    echo -e "${GREEN}Services started with docker-compose!${NC}"
    echo -e "${BLUE}Access the application at: http://localhost:3000${NC}"
    echo
    echo -e "${YELLOW}Use 'docker-compose logs -f' to see logs${NC}"
    echo -e "${YELLOW}Use 'docker-compose down' to stop services${NC}"
}

# Main script logic
check_docker

case "${1:-help}" in
    build)
        build_image
        ;;
    run)
        build_image
        run_container
        ;;
    start)
        start_container
        ;;
    stop)
        stop_container
        ;;
    restart)
        restart_container
        ;;
    logs)
        show_logs
        ;;
    shell)
        open_shell
        ;;
    clean)
        clean_up
        ;;
    status)
        show_status
        ;;
    compose)
        run_compose
        ;;
    help|--help|-h)
        print_help
        ;;
    *)
        echo -e "${RED}Unknown command: $1${NC}"
        echo
        print_help
        exit 1
        ;;
esac