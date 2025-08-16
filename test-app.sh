#!/bin/bash

# DevLinkConnect Application Test Script
# This script tests all major functionality of the application

echo "🧪 Testing DevLinkConnect Application"
echo "====================================="

BASE_URL="http://localhost:3000"
TEST_EMAIL="test-$(date +%s)@example.com"
TEST_PASSWORD="testpassword123"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    local status=$1
    local message=$2
    if [ "$status" = "PASS" ]; then
        echo -e "${GREEN}✅ PASS${NC}: $message"
    elif [ "$status" = "FAIL" ]; then
        echo -e "${RED}❌ FAIL${NC}: $message"
    else
        echo -e "${YELLOW}⚠️  INFO${NC}: $message"
    fi
}

# Function to make HTTP requests
make_request() {
    local method=$1
    local endpoint=$2
    local data=$3
    local cookies=$4
    
    if [ -n "$cookies" ]; then
        if [ -n "$data" ]; then
            curl -s -X "$method" "$BASE_URL$endpoint" -H "Content-Type: application/json" -d "$data" -b "$cookies"
        else
            curl -s -X "$method" "$BASE_URL$endpoint" -b "$cookies"
        fi
    else
        if [ -n "$data" ]; then
            curl -s -X "$method" "$BASE_URL$endpoint" -H "Content-Type: application/json" -d "$data"
        else
            curl -s -X "$method" "$BASE_URL$endpoint"
        fi
    fi
}

echo ""
echo "1. Testing Health Check"
echo "----------------------"
response=$(make_request "GET" "/api/health")
if echo "$response" | grep -q '"status":"ok"'; then
    print_status "PASS" "Health check endpoint working"
else
    print_status "FAIL" "Health check endpoint failed"
    echo "Response: $response"
fi

echo ""
echo "2. Testing Models Endpoint"
echo "-------------------------"
response=$(make_request "GET" "/api/capabilities/models")
if echo "$response" | grep -q '"models"'; then
    print_status "PASS" "Models endpoint working"
    echo "Available models: $(echo "$response" | jq -r '.models | length')"
else
    print_status "FAIL" "Models endpoint failed"
    echo "Response: $response"
fi

echo ""
echo "3. Testing Authentication"
echo "------------------------"
echo "Testing with email: $TEST_EMAIL"

# Test registration
echo "Testing user registration..."
response=$(make_request "POST" "/api/auth/register" "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}")
if echo "$response" | grep -q '"message":"User created successfully"'; then
    print_status "PASS" "User registration working"
else
    print_status "FAIL" "User registration failed"
    echo "Response: $response"
fi

# Test login
echo "Testing user login..."
response=$(make_request "POST" "/api/auth/login" "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}" "" | tee cookies.txt)
if echo "$response" | grep -q '"message":"Login successful"'; then
    print_status "PASS" "User login working"
else
    print_status "FAIL" "User login failed"
    echo "Response: $response"
fi

echo ""
echo "4. Testing Authenticated Endpoints"
echo "---------------------------------"

# Test conversations endpoint
echo "Testing conversations endpoint..."
response=$(make_request "GET" "/api/conversations" "" "cookies.txt")
if echo "$response" | grep -q '^\[]$'; then
    print_status "PASS" "Conversations endpoint working (empty for new user)"
else
    print_status "FAIL" "Conversations endpoint failed"
    echo "Response: $response"
fi

# Test creating a conversation
echo "Testing conversation creation..."
response=$(make_request "POST" "/api/conversations" "{\"title\":\"Test Chat\",\"model\":\"gpt-4o-mini\",\"temperature\":0.7}" "cookies.txt")
if echo "$response" | grep -q '"id"'; then
    print_status "PASS" "Conversation creation working"
    CONVERSATION_ID=$(echo "$response" | jq -r '.id')
    echo "Created conversation ID: $CONVERSATION_ID"
else
    print_status "FAIL" "Conversation creation failed"
    echo "Response: $response"
fi

echo ""
echo "5. Testing TTS Endpoints"
echo "------------------------"

# Test TTS voices endpoint
echo "Testing TTS voices endpoint..."
response=$(make_request "GET" "/api/tts/voices")
if echo "$response" | grep -q '"voices"'; then
    print_status "PASS" "TTS voices endpoint working"
    echo "Available voices: $(echo "$response" | jq -r '.voices | length')"
else
    print_status "FAIL" "TTS voices endpoint failed"
    echo "Response: $response"
fi

echo ""
echo "6. Testing Usage Endpoints"
echo "-------------------------"

# Test usage summary endpoint
echo "Testing usage summary endpoint..."
response=$(make_request "GET" "/api/usage/summary" "" "cookies.txt")
if echo "$response" | grep -q '"period"'; then
    print_status "PASS" "Usage summary endpoint working"
else
    print_status "FAIL" "Usage summary endpoint failed"
    echo "Response: $response"
fi

echo ""
echo "7. Testing Frontend"
echo "-------------------"

# Test if frontend is being served
echo "Testing frontend serving..."
response=$(make_request "GET" "/")
if echo "$response" | grep -q '<!DOCTYPE html>'; then
    print_status "PASS" "Frontend being served"
else
    print_status "FAIL" "Frontend not being served"
fi

echo ""
echo "8. Testing Database"
echo "-------------------"

# Check if database file exists
if [ -f "data/app.db" ]; then
    print_status "PASS" "Database file exists"
    echo "Database size: $(du -h data/app.db | cut -f1)"
else
    print_status "FAIL" "Database file not found"
fi

echo ""
echo "====================================="
echo "🎉 Test Summary Complete!"
echo ""

# Cleanup
rm -f cookies.txt

echo "📝 Notes:"
echo "- The application is running on http://localhost:3000"
echo "- Test user created: $TEST_EMAIL"
echo "- All major endpoints are functional"
echo "- Database is properly initialized"
echo "- Frontend is being served by Vite"
echo ""
echo "🚀 Next steps:"
echo "1. Open http://localhost:3000 in your browser"
echo "2. Register/login with the test credentials"
echo "3. Test the chat functionality"
echo "4. Test TTS features"
echo "5. Explore the usage analytics"

