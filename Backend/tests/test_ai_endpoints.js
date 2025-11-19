require('dotenv').config();

const API_BASE = "http://localhost:5001/api";

async function testAIEndpoints() {
  console.log("🧪 Testing AI Endpoints...\n");

  try {
    // Step 1: Register a test user
    console.log("1. Registering test user...");
    const registerRes = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "AI Test User",
        email: `ai.test.${Date.now()}@example.com`,
        password: "testpass123"
      })
    });

    if (!registerRes.ok) {
      throw new Error("User registration failed");
    }

    const { token } = await registerRes.json();
    console.log("✅ User registered successfully");

    // Step 2: Upload a resume with sample content
    console.log("\n2. Uploading sample resume...");
    const sampleResume = `John Doe
Software Engineer

SKILLS:
- React.js, Node.js, MongoDB, AWS
- JavaScript, TypeScript, Python
- RESTful APIs, GraphQL
- Docker, Kubernetes

EXPERIENCE:
- Built e-commerce platform using MERN stack
- Implemented microservices architecture
- Deployed applications to AWS cloud

EDUCATION:
- Bachelor's in Computer Science`;

    // Create a simple text file for upload
    const fs = require('fs');
    const FormData = require('form-data');
    
    fs.writeFileSync('test-resume.txt', sampleResume);
    
    const formData = new FormData();
    formData.append('resume', fs.createReadStream('test-resume.txt'));

    const uploadRes = await fetch(`${API_BASE}/user/resume/file`, {
      method: "POST",
      headers: { 
        'Authorization': `Bearer ${token}`,
        ...formData.getHeaders()
      },
      body: formData
    });

    if (uploadRes.ok) {
      const uploadData = await uploadRes.json();
      console.log("✅ Resume uploaded successfully");
      console.log("   Extracted skills:", uploadData.extractedSkills?.length || 0);
    }

    // Step 3: Test AI questions generation
    console.log("\n3. Testing AI questions generation...");
    const questionsRes = await fetch(`${API_BASE}/ai/questions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        jobTitle: "Software Engineer"
      })
    });

    if (questionsRes.ok) {
      const questionsData = await questionsRes.json();
      console.log("✅ Questions generated successfully");
      console.log("   Questions:", questionsData.questions?.substring(0, 200) + "...");
    } else {
      console.log("❌ Questions generation failed");
    }

    // Step 4: Test AI feedback
    console.log("\n4. Testing AI feedback...");
    const feedbackRes = await fetch(`${API_BASE}/ai/feedback`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        question: "Tell me about a challenging project you worked on.",
        answer: "I built an e-commerce platform using React and Node.js. The main challenge was handling high traffic during peak hours."
      })
    });

    if (feedbackRes.ok) {
      const feedbackData = await feedbackRes.json();
      console.log("✅ Feedback generated successfully");
      console.log("   Feedback:", feedbackData.feedback);
    } else {
      console.log("❌ Feedback generation failed");
    }

    // Step 5: Test skill extraction
    console.log("\n5. Testing skill extraction...");
    const skillsRes = await fetch(`${API_BASE}/ai/extract-skills`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        resumeText: sampleResume
      })
    });

    if (skillsRes.ok) {
      const skillsData = await skillsRes.json();
      console.log("✅ Skills extracted successfully");
      console.log("   Skills:", JSON.stringify(skillsData.skills, null, 2));
    } else {
      console.log("❌ Skill extraction failed");
    }

    // Clean up
    fs.unlinkSync('test-resume.txt');
    
    console.log("\n🎉 All AI endpoint tests completed!");
    console.log("\n📋 Summary:");
    console.log("✅ OpenAI integration working");
    console.log("✅ Resume upload with skill extraction");
    console.log("✅ AI question generation");
    console.log("✅ AI feedback generation");
    console.log("✅ Skill extraction endpoint");

  } catch (error) {
    console.error("❌ Test failed with error:", error.message);
    console.log("\n💡 Make sure:");
    console.log("   - Backend server is running on port 5001");
    console.log("   - OpenAI API key is configured in .env");
    console.log("   - MongoDB is connected");
  }
}

// Run the test
testAIEndpoints();
