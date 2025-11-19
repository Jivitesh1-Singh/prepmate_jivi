// Simple API test script for PrepMate backend
// Run this with: node test-api.js

const API_BASE = "http://localhost:5001/api";

async function testAPI() {
  console.log("🧪 Testing PrepMate API...\n");

  try {
    // Test 1: Health check
    console.log("1. Testing health check...");
    const healthRes = await fetch(`${API_BASE.replace("/api", "")}/ping`);
    if (healthRes.ok) {
      console.log("✅ Health check passed");
    } else {
      console.log("❌ Health check failed");
    }

    // Test 2: Register a test user
    console.log("\n2. Testing user registration...");
    const registerRes = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test User",
        email: `test${Date.now()}@example.com`,
        password: "testpass123",
      }),
    });

    if (registerRes.ok) {
      const registerData = await registerRes.json();
      console.log("✅ User registration successful");
      console.log("   Token received:", registerData.token ? "Yes" : "No");

      // Test 3: Login with the same user
      console.log("\n3. Testing user login...");
      const loginRes = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: `test${Date.now() - 1}@example.com`,
          password: "testpass123",
        }),
      });

      if (loginRes.ok) {
        const loginData = await loginRes.json();
        console.log("✅ User login successful");
        console.log("   Token received:", loginData.token ? "Yes" : "No");

        // Test 4: Get user profile (protected route)
        console.log("\n4. Testing protected route access...");
        const profileRes = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${loginData.token}` },
        });

        if (profileRes.ok) {
          const profileData = await profileRes.json();
          console.log("✅ Protected route access successful");
          console.log("   User name:", profileData.user?.name);
        } else {
          console.log("❌ Protected route access failed");
        }
      } else {
        console.log("❌ User login failed");
      }
    } else {
      console.log("❌ User registration failed");
      const errorData = await registerRes.json();
      console.log("   Error:", errorData.error);
    }

    console.log("\n🎉 API testing completed!");
  } catch (error) {
    console.error("❌ Test failed with error:", error.message);
    console.log("\n💡 Make sure:");
    console.log("   - MongoDB is running");
    console.log("   - Backend server is running on port 5001");
    console.log("   - .env file is configured");
  }
}

// Run the test
testAPI();
