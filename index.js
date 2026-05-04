
```javascript
const Anthropic = require("@anthropic-ai/sdk");
const readline = require("readline");

const client = new Anthropic();

// Initialize readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Budget data structure
let budget = {
  income: 0,
  expenses: {
    housing: 0,
    food: 0,
    transportation: 0,
    utilities: 0,
    entertainment: 0,
    healthcare: 0,
    savings: 0,
    other: 0,
  },
};

// Conversation history for multi-turn interactions
let conversationHistory = [];

// Function to prompt user input
function prompt(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

// Function to send message to Claude and get response
async function chat(userMessage) {
  conversationHistory.push({
    role: "user",
    content: userMessage,
  });

  try {
    const response = await client.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1024,
      system: `You are a helpful personal finance advisor AI. You're helping the user manage their monthly budget. 
Current budget state:
- Monthly Income: $${budget.income}
- Expenses: ${JSON.stringify(budget.expenses, null, 2)}
- Total Expenses: $${Object.values(budget.expenses).reduce((a, b) => a + b, 0)}
- Remaining: $${budget.income - Object.values(budget.expenses).reduce((a, b) => a + b, 0)}

Help the user:
1. Set up their monthly income
2. Track expenses by category
3. Analyze spending patterns
4. Get budget recommendations
5. Plan savings goals

Always provide clear, actionable advice and ask clarifying questions when needed.`,
      messages: conversationHistory,
    });

    const assistantMessage =
      response.content[0].type === "text" ? response.content[0].text : "";

    conversationHistory.push({
      role: "assistant",
      content: assistantMessage,
    });

    return assistantMessage;
  } catch (error) {
    console.error("Error communicating with Claude:", error);
    throw error;
  }
}

// Function to update budget based on user input
function updateBudget(category, amount) {
  if (category.toLowerCase() === "income") {
    budget.income = parseFloat(amount);
    return `Income set to $${budget.income}`;
  } else if (budget.expenses.hasOwnProperty(category.toLowerCase())) {
    budget.expenses[category.toLowerCase()] = parseFloat(amount);
    return `${category} expense set to $${amount}`;
  }
  return null;
}

// Function to display budget summary
function displayBudgetSummary() {
  const totalExpenses = Object.values(budget.expenses).reduce((a, b) => a + b, 0);
  const remaining = budget.income - totalExpenses;

  console.log("\n========== BUDGET SUMMARY ==========");
  console.log(`Monthly Income: $${budget.income}`);
  console.log("\nExpenses by Category:");
  for (const [category, amount] of Object.entries(budget.expenses)) {
    if (amount > 0) {
      const percentage = ((amount / budget.income) * 100).toFixed(1);
      console.log(`  ${category.padEnd(20)} $${amount.toFixed(2).padStart(8)} (${percentage}%)`);
    }
  }
  console.log("-".repeat(40));
  console.log(`Total Expenses: $${totalExpenses.toFixed(2)}`);
  console.log(`Remaining: $${remaining.toFixed(2)}`);
  console.log(`Savings Rate: ${((remaining / budget.income) * 100).toFixed(1)}%`);
  console.log("====================================\n");
}

// Main conversation loop
async function main() {
  console.log("Welcome to the Personal Budget Simulator!");
  console.log(
    "I'll help you manage your monthly finances using AI-powered advice."
  );
  console.log(
    "\nYou can tell me things like:"
  );
  console.log("  - 'My income is $5000'");
  console.log("  - 'I spend $1200 on rent'");
  console.log("  - 'Show my budget'");
  console.log("  - 'Give me advice on saving'");
  console.log("  - 'Exit' to quit\n");

  try {
    // Initial greeting from the assistant
    const greeting = await chat(
      "Hello! I want to start planning my monthly budget. Can you help me get started?"
    );
    console.log(`Assistant: ${greeting}\n`);

    // Main conversation loop
    while (true) {
      const userInput = await prompt("You: ");

      if (userInput.toLowerCase() === "exit") {
        console.log("Thank you for using the Budget Simulator. Goodbye!");
        break;
      }

      if (userInput.toLowerCase() === "show budget") {
        displayBudgetSummary();
        continue;
      }

      // Process budget updates from user input
      const incomeMatch = userInput.match(/income[:\s]+\$?(\d+(?:\.\d{2})?)/i);
      if (incomeMatch) {
        updateBudget("income", incomeMatch[1]);
      }

      const expenseMatch = userInput.match(
        /(?:spend|expense|cost)[\s:]+\$?(\d+(?:\.\d{2})?)\s+(?:on\s+)?([a-z\s]+)/i
      );
      if (expenseMatch) {
        const amount = expenseMatch[1];
        const category = expenseMatch[2].trim();

        // Map user input to categories
        const categoryMap = {
          