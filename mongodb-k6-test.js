import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// Custom metrics
const successfulRequests = new Counter('successful_requests');
const failedRequests = new Counter('failed_requests');
const successRate = new Rate('success_rate');
const queryTimes = new Trend('query_times');  // Changed from Counter to Trend

export const options = {
  vus: 10,
  iterations: 20,
  duration: '30s',
  
  thresholds: {
    http_req_duration: ['p(95)<40000'],    // 95% of requests should be below 40s
    http_req_failed: ['rate<0.1'],         // Error rate should be below 10%
    success_rate: ['rate>0.9'],            // Success rate should be above 90%
    'query_times': ['p(95)<38000'],        // 95% of query times below 38s
  },
};

export default function () {
  const response = http.get('http://localhost:3001/mongo-query');
  
  // Check if request was successful and had valid data
  const isSuccess = check(response, {
    'status is 200': (r) => r.status === 200,
    'has valid data': (r) => {
      try {
        const data = r.json();
        return data.data && data.data.length > 0;
      } catch (e) {
        return false;
      }
    },
    'query time tracked': (r) => {
      try {
        const data = r.json();
        queryTimes.add(data.queryTime);
        return true;
      } catch (e) {
        return false;
      }
    }
  });
  
  // Update metrics
  if (isSuccess) {
    successfulRequests.add(1);
    successRate.add(1);
  } else {
    failedRequests.add(1);
    successRate.add(0);
    console.error(`Request failed: ${response.status} - ${response.body}`);
  }
  
  sleep(1);
}

export function setup() {
  console.log('Starting MongoDB Load Test');
  console.log('Target: http://localhost:3001/mongo-query');
  console.log(`Configuration: ${options.vus} VUs, ${options.iterations} iterations`);
  
  // Test if endpoint is reachable
  const testResponse = http.get('http://localhost:3001/mongo-query');
  if (testResponse.status !== 200) {
    console.error('Warning: MongoDB endpoint returned:', testResponse.status);
  }
}

export function teardown() {
  console.log('MongoDB Load Test completed!');
}