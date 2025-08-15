import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';

// Custom metrics
const successfulRequests = new Counter('successful_requests');
const failedRequests = new Counter('failed_requests');
const successRate = new Rate('success_rate');

// Load test configuration
export const options = {
  // Equivalent to 10 users × 5 requests = 50 total requests
  vus: 300,           // 10 virtual users
  iterations:15000,    // Total 50 iterations (5 per user)
  duration: '30s',   // Maximum duration (will likely finish earlier)
  
  // Alternative configuration options you can use:
  
  // Option 1: Fixed iterations per user
  // scenarios: {
  //   shared_iterations: {
  //     executor: 'shared-iterations',
  //     vus: 10,
  //     iterations: 50,
  //   },
  // },
  
  // Option 2: More realistic load test with ramp-up
  // stages: [
  //   { duration: '5s', target: 5 },   // Ramp up to 5 users
  //   { duration: '10s', target: 10 }, // Ramp up to 10 users
  //   { duration: '10s', target: 10 }, // Stay at 10 users
  //   { duration: '5s', target: 0 },   // Ramp down
  // ],
  
  thresholds: {
    http_req_duration: ['p(95)<2000'], // 95% of requests should be below 2s
    http_req_failed: ['rate<0.1'],     // Error rate should be below 10%
    success_rate: ['rate>0.9'],        // Success rate should be above 90%
  },
};

export default function () {
  const response = http.get('http://localhost:3000/run-query');
  
  // Check if request was successful
  const isSuccess = check(response, {
    'status is 200': (r) => r.status === 200,
    'response has data': (r) => r.body && r.body.length > 0,
    'response time < 2000ms': (r) => r.timings.duration < 2000,
  });
  
  // Update custom metrics
  if (isSuccess) {
    successfulRequests.add(1);
    successRate.add(1);
  } else {
    failedRequests.add(1);
    successRate.add(0);
    console.error(`Request failed: ${response.status} - ${response.body}`);
  }
  
  // Optional: Add small delay between requests
  // sleep(0.1); // 100ms delay
}

// Setup function (runs once before the test)
export function setup() {
  console.log('Starting K6 load test for db-test4.js endpoint...');
  console.log('Target: http://localhost:3000/run-query');
  console.log('Configuration: 10 VUs, 50 total iterations');
  console.log('This matches the original db-test4.js load test pattern');
  
  // Optional: Test if the endpoint is reachable
  const testResponse = http.get('http://localhost:3000/run-query');
  if (testResponse.status !== 200) {
    console.error('Warning: Test endpoint returned:', testResponse.status);
  }
}

// Teardown function (runs once after the test)
export function teardown() {
  console.log('Load test completed!');
}