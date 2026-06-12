document.addEventListener("DOMContentLoaded", () => {
    const arrayInput = document.getElementById("arrayInput");
    const randomBtn = document.getElementById("randomBtn");
    const compareBtn = document.getElementById("compareBtn");
    const arraySize = document.getElementById("arraySize");
    const arraySizeLabel = document.getElementById("arraySizeLabel");
    const comparisonSection = document.getElementById("comparisonSection");
    const sortedOutput = document.getElementById("sortedOutput");
    const algoCards = document.querySelectorAll(".algo-card");

    let comparisonChart = null;

    arraySize.addEventListener("input", () => {
        arraySizeLabel.textContent = arraySize.value;
    });

    randomBtn.addEventListener("click", () => {
        const size = parseInt(arraySize.value, 10);
        const randomArr = Array.from({length: size}, () => Math.floor(Math.random() * 500) + 1);
        arrayInput.value = randomArr.join(', ');
    });

    // Clicking an algorithm card stores the array and navigates to its result page
    algoCards.forEach(card => {
        card.addEventListener("click", (e) => {
            e.preventDefault();
            const key = card.dataset.key;
            const arr = getCleanArray();
            if (arr.length === 0) {
                alert("Please enter a valid list of numbers first.");
                return;
            }
            sessionStorage.setItem("sortArray", JSON.stringify(arr));
            window.location.href = `/result/${key}`;
        });
    });

    compareBtn.addEventListener("click", async () => {
        const arr = getCleanArray();
        if (arr.length === 0) {
            alert("Please enter a valid list of numbers.");
            return;
        }

        comparisonSection.style.display = "block";
        sortedOutput.innerText = "Running benchmark across all algorithms...";
        compareBtn.disabled = true;

        try {
            const response = await fetch('/api/sort', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ array: arr })
            });

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                throw new Error(err.error || "Benchmark request failed.");
            }

            const data = await response.json();
            const r = data.results;
            const order = ['bubble', 'selection', 'insertion', 'merge', 'quick', 'heap', 'radix'];
            const labels = ['Bubble', 'Selection', 'Insertion', 'Merge', 'Quick', 'Heap', 'Radix'];
            const stepsArray = order.map(k => r[k] ? r[k].steps : 0);

            updateChart(labels, stepsArray);
            sortedOutput.innerText = `Sorted Result Preview: [ ${data.sortedPreview.join(', ')} ]`;
        } catch (error) {
            sortedOutput.innerText = `Error: ${error.message}`;
        } finally {
            compareBtn.disabled = false;
        }
    });

    function getCleanArray() {
        return arrayInput.value.split(',')
            .map(num => parseInt(num.trim(), 10))
            .filter(num => !isNaN(num));
    }

    function updateChart(labels, data) {
        const ctx = document.getElementById('comparisonChart').getContext('2d');
        if (comparisonChart) comparisonChart.destroy();

        comparisonChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Operations Count (Steps)',
                    data: data,
                    backgroundColor: [
                        'rgba(255, 94, 126, 0.55)',
                        'rgba(255, 187, 0, 0.55)',
                        'rgba(167, 139, 250, 0.55)',
                        'rgba(16, 185, 129, 0.55)',
                        'rgba(59, 130, 246, 0.55)',
                        'rgba(249, 115, 22, 0.55)',
                        'rgba(20, 184, 166, 0.55)'
                    ],
                    borderColor: ['#FF5E7E', '#FFBB00', '#A78BFA', '#10B981', '#3B82F6', '#F97316', '#14B8A6'],
                    borderWidth: 2,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { labels: { color: '#9CA3AF', font: { family: 'Inter', size: 12 } } }
                },
                scales: {
                    x: {
                        grid: { color: '#1F2937' },
                        ticks: { color: '#9CA3AF', font: { family: 'Inter' } }
                    },
                    y: {
                        grid: { color: '#1F2937' },
                        ticks: { color: '#9CA3AF', font: { family: 'JetBrains Mono' } },
                        title: { display: true, text: 'Total Steps', color: '#9CA3AF' }
                    }
                }
            }
        });
    }
});