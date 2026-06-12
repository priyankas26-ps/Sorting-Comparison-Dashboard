document.addEventListener("DOMContentLoaded", () => {
    const arrayInput = document.getElementById("arrayInput");
    const randomBtn = document.getElementById("randomBtn");
    const visualizeBtn = document.getElementById("visualizeBtn");
    const benchmarkBtn = document.getElementById("benchmarkBtn");
    const arraySize = document.getElementById("arraySize");
    const arraySizeLabel = document.getElementById("arraySizeLabel");
    const speedRange = document.getElementById("speedRange");
    const algoSwitch = document.getElementById("algoSwitch");
    const barsContainer = document.getElementById("barsContainer");
    const vizComparisons = document.getElementById("vizComparisons");
    const vizSwaps = document.getElementById("vizSwaps");
    const vizStatus = document.getElementById("vizStatus");
    const sortedOutput = document.getElementById("sortedOutput");
    const resultSteps = document.getElementById("resultSteps");
    const resultTime = document.getElementById("resultTime");

    let resultChart = null;
    let isAnimating = false;

    // Restore array passed from home page, if any
    const stored = sessionStorage.getItem("sortArray");
    if (stored) {
        try {
            const arr = JSON.parse(stored);
            if (Array.isArray(arr) && arr.length > 0) {
                arrayInput.value = arr.join(', ');
            }
        } catch (e) { /* ignore */ }
        sessionStorage.removeItem("sortArray");
    }

    arraySize.addEventListener("input", () => {
        arraySizeLabel.textContent = arraySize.value;
    });

    algoSwitch.addEventListener("change", () => {
        window.location.href = `/result/${algoSwitch.value}`;
    });

    randomBtn.addEventListener("click", (e) => {
        e.preventDefault();
        const size = parseInt(arraySize.value, 10);
        const randomArr = Array.from({length: size}, () => Math.floor(Math.random() * 500) + 1);
        arrayInput.value = randomArr.join(', ');
        renderBars(randomArr);
    });

    visualizeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        startVisualization();
    });

    benchmarkBtn.addEventListener("click", (e) => {
        e.preventDefault();
        runBenchmark();
    });

    renderBars(getCleanArray());

    function getCleanArray() {
        return arrayInput.value.split(',')
            .map(num => parseInt(num.trim(), 10))
            .filter(num => !isNaN(num));
    }

    function renderBars(arr, highlights = {}) {
        barsContainer.innerHTML = '';
        if (arr.length === 0) return;
        const maxVal = Math.max(...arr, 1);

        arr.forEach((val, idx) => {
            const bar = document.createElement('div');
            bar.className = 'bar';
            bar.style.height = `${(val / maxVal) * 100}%`;

            if (highlights.comparing && highlights.comparing.includes(idx)) bar.classList.add('comparing');
            if (highlights.swapping && highlights.swapping.includes(idx)) bar.classList.add('swapping');
            if (highlights.sorted && highlights.sorted.includes(idx)) bar.classList.add('sorted');
            if (highlights.pivot === idx) bar.classList.add('pivot');

            barsContainer.appendChild(bar);
        });
    }

    function getDelay() {
        const speed = parseInt(speedRange.value, 10);
        return Math.max(1, 210 - speed * 2);
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function toggleControls(disabled) {
        visualizeBtn.disabled = disabled;
        benchmarkBtn.disabled = disabled;
        randomBtn.disabled = disabled;
        algoSwitch.disabled = disabled;
    }

    async function startVisualization() {
        if (isAnimating) return;
        const arr = getCleanArray();
        if (arr.length === 0) {
            alert("Please enter a valid list of numbers.");
            return;
        }

        isAnimating = true;
        toggleControls(true);
        vizStatus.textContent = "Running";
        vizStatus.className = "status-running";
        vizComparisons.textContent = "Comparisons: 0";
        vizSwaps.textContent = "Swaps: 0";

        const generators = {
            bubble: bubbleSortGen,
            selection: selectionSortGen,
            insertion: insertionSortGen,
            merge: mergeSortGen,
            quick: quickSortGen,
            heap: heapSortGen,
            radix: radixSortGen
        };

        const gen = generators[window.ALGO_KEY](arr.slice());
        let comparisons = 0;
        let swaps = 0;
        let lastArray = arr.slice();

        for (const step of gen) {
            if (step.type === 'compare') {
                comparisons++;
                vizComparisons.textContent = `Comparisons: ${comparisons.toLocaleString()}`;
            }
            if (step.type === 'swap' || step.type === 'overwrite') {
                swaps++;
                vizSwaps.textContent = `Swaps: ${swaps.toLocaleString()}`;
            }
            lastArray = step.array;
            renderBars(step.array, step.highlights);
            await sleep(getDelay());
        }

        renderBars(lastArray, { sorted: lastArray.map((_, i) => i) });
        vizStatus.textContent = "Done";
        vizStatus.className = "status-done";
        isAnimating = false;
        toggleControls(false);
    }

    /* --- Generator-based sorting algorithms for visualization --- */

    function rangeFrom(start, end) {
        const out = [];
        for (let i = start; i < end; i++) out.push(i);
        return out;
    }

    function* bubbleSortGen(arr) {
        const a = arr.slice();
        const n = a.length;
        for (let i = 0; i < n - 1; i++) {
            for (let j = 0; j < n - i - 1; j++) {
                yield { type: 'compare', array: a.slice(), highlights: { comparing: [j, j+1], sorted: rangeFrom(n - i, n) } };
                if (a[j] > a[j+1]) {
                    [a[j], a[j+1]] = [a[j+1], a[j]];
                    yield { type: 'swap', array: a.slice(), highlights: { swapping: [j, j+1], sorted: rangeFrom(n - i, n) } };
                }
            }
        }
        yield { type: 'done', array: a.slice(), highlights: { sorted: rangeFrom(0, n) } };
    }

    function* selectionSortGen(arr) {
        const a = arr.slice();
        const n = a.length;
        for (let i = 0; i < n - 1; i++) {
            let minIdx = i;
            for (let j = i + 1; j < n; j++) {
                yield { type: 'compare', array: a.slice(), highlights: { comparing: [minIdx, j], sorted: rangeFrom(0, i) } };
                if (a[j] < a[minIdx]) minIdx = j;
            }
            if (minIdx !== i) {
                [a[i], a[minIdx]] = [a[minIdx], a[i]];
                yield { type: 'swap', array: a.slice(), highlights: { swapping: [i, minIdx], sorted: rangeFrom(0, i) } };
            }
        }
        yield { type: 'done', array: a.slice(), highlights: { sorted: rangeFrom(0, n) } };
    }

    function* insertionSortGen(arr) {
        const a = arr.slice();
        const n = a.length;
        for (let i = 1; i < n; i++) {
            let key = a[i];
            let j = i - 1;
            yield { type: 'compare', array: a.slice(), highlights: { comparing: [i], sorted: rangeFrom(0, i) } };
            while (j >= 0 && a[j] > key) {
                a[j+1] = a[j];
                yield { type: 'overwrite', array: a.slice(), highlights: { swapping: [j, j+1] } };
                j--;
            }
            a[j+1] = key;
        }
        yield { type: 'done', array: a.slice(), highlights: { sorted: rangeFrom(0, n) } };
    }

    function* mergeSortGen(arr) {
        const a = arr.slice();
        const n = a.length;

        function* sortRange(lo, hi) {
            if (hi - lo <= 1) return;
            const mid = Math.floor((lo + hi) / 2);
            yield* sortRange(lo, mid);
            yield* sortRange(mid, hi);

            const left = a.slice(lo, mid);
            const right = a.slice(mid, hi);
            let i = 0, j = 0, k = lo;

            while (i < left.length && j < right.length) {
                yield { type: 'compare', array: a.slice(), highlights: { comparing: [lo + i, mid + j] } };
                if (left[i] <= right[j]) { a[k] = left[i]; i++; } else { a[k] = right[j]; j++; }
                yield { type: 'overwrite', array: a.slice(), highlights: { swapping: [k] } };
                k++;
            }
            while (i < left.length) {
                a[k] = left[i];
                yield { type: 'overwrite', array: a.slice(), highlights: { swapping: [k] } };
                i++; k++;
            }
            while (j < right.length) {
                a[k] = right[j];
                yield { type: 'overwrite', array: a.slice(), highlights: { swapping: [k] } };
                j++; k++;
            }
        }

        yield* sortRange(0, n);
        yield { type: 'done', array: a.slice(), highlights: { sorted: rangeFrom(0, n) } };
    }

    function* quickSortGen(arr) {
        const a = arr.slice();
        const n = a.length;

        function* sortRange(low, high) {
            if (low < high) {
                const pivot = a[high];
                let i = low - 1;
                for (let j = low; j < high; j++) {
                    yield { type: 'compare', array: a.slice(), highlights: { comparing: [j], pivot: high } };
                    if (a[j] < pivot) {
                        i++;
                        [a[i], a[j]] = [a[j], a[i]];
                        yield { type: 'swap', array: a.slice(), highlights: { swapping: [i, j], pivot: high } };
                    }
                }
                [a[i+1], a[high]] = [a[high], a[i+1]];
                yield { type: 'swap', array: a.slice(), highlights: { swapping: [i+1, high] } };
                const pi = i + 1;
                yield* sortRange(low, pi - 1);
                yield* sortRange(pi + 1, high);
            }
        }

        if (n > 0) yield* sortRange(0, n - 1);
        yield { type: 'done', array: a.slice(), highlights: { sorted: rangeFrom(0, n) } };
    }

    function* heapSortGen(arr) {
        const a = arr.slice();
        const n = a.length;

        function* heapify(size, root) {
            let largest = root;
            const left = 2 * root + 1;
            const right = 2 * root + 2;

            if (left < size) {
                yield { type: 'compare', array: a.slice(), highlights: { comparing: [left, largest] } };
                if (a[left] > a[largest]) largest = left;
            }
            if (right < size) {
                yield { type: 'compare', array: a.slice(), highlights: { comparing: [right, largest] } };
                if (a[right] > a[largest]) largest = right;
            }
            if (largest !== root) {
                [a[root], a[largest]] = [a[largest], a[root]];
                yield { type: 'swap', array: a.slice(), highlights: { swapping: [root, largest] } };
                yield* heapify(size, largest);
            }
        }

        for (let i = Math.floor(n / 2) - 1; i >= 0; i--) yield* heapify(n, i);

        for (let i = n - 1; i > 0; i--) {
            [a[0], a[i]] = [a[i], a[0]];
            yield { type: 'swap', array: a.slice(), highlights: { swapping: [0, i], sorted: rangeFrom(i, n) } };
            yield* heapify(i, 0);
        }
        yield { type: 'done', array: a.slice(), highlights: { sorted: rangeFrom(0, n) } };
    }

    function* radixSortGen(arr) {
        let a = arr.slice();
        const n = a.length;
        if (n === 0) return;

        const minVal = Math.min(...a);
        const offset = minVal < 0 ? -minVal : 0;
        let shifted = a.map(x => x + offset);
        const maxVal = Math.max(...shifted);
        let exp = 1;

        while (Math.floor(maxVal / exp) > 0) {
            const buckets = Array.from({length: 10}, () => []);
            for (let i = 0; i < n; i++) {
                const digit = Math.floor(shifted[i] / exp) % 10;
                buckets[digit].push(shifted[i]);
                yield {
                    type: 'compare',
                    array: shifted.map(x => x - offset),
                    highlights: { comparing: [i] }
                };
            }
            const output = [];
            for (let d = 0; d < 10; d++) {
                for (const val of buckets[d]) {
                    output.push(val);
                    yield {
                        type: 'overwrite',
                        array: output.concat(shifted.slice(output.length)).map(x => x - offset),
                        highlights: { swapping: [output.length - 1] }
                    };
                }
            }
            shifted = output;
            exp *= 10;
        }

        const result = shifted.map(x => x - offset);
        yield { type: 'done', array: result, highlights: { sorted: rangeFrom(0, n) } };
    }

    /* --- Benchmark --- */

    function updateResultChart(steps, timeMs) {
        const ctx = document.getElementById('resultChart').getContext('2d');
        if (resultChart) resultChart.destroy();

        resultChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Total Steps', 'Time (ms) ×100'],
                datasets: [{
                    label: window.ALGO_KEY,
                    data: [steps, timeMs * 100],
                    backgroundColor: ['rgba(99, 102, 241, 0.55)', 'rgba(16, 185, 129, 0.55)'],
                    borderColor: ['#6366F1', '#10B981'],
                    borderWidth: 2,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { color: '#1F2937' },
                        ticks: { color: '#9CA3AF', font: { family: 'Inter' } }
                    },
                    y: {
                        grid: { color: '#1F2937' },
                        ticks: { color: '#9CA3AF', font: { family: 'JetBrains Mono' } }
                    }
                }
            }
        });
    }

    async function runBenchmark() {
        const arr = getCleanArray();
        if (arr.length === 0) {
            alert("Please enter a valid list of numbers.");
            return;
        }

        sortedOutput.innerText = "Running benchmark...";
        benchmarkBtn.disabled = true;

        try {
            const response = await fetch('/api/sort', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ array: arr, algorithm: window.ALGO_KEY })
            });

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                throw new Error(err.error || "Benchmark request failed.");
            }

            const data = await response.json();
            resultSteps.innerText = data.result.steps.toLocaleString();
            resultTime.innerText = `${data.result.time} ms`;
            sortedOutput.innerText = `Sorted Result: [ ${data.sortedPreview.join(', ')} ]`;
            updateResultChart(data.result.steps, data.result.time);
        } catch (error) {
            sortedOutput.innerText = `Error: ${error.message}`;
        } finally {
            benchmarkBtn.disabled = false;
        }
    }
});