from flask import Flask, render_template, request, jsonify, abort
import time

app = Flask(__name__)


# --- Sorting algorithms (instrumented) ---

def bubble_sort(arr):
    a = list(arr)
    steps = 0
    n = len(a)
    start = time.perf_counter()
    for i in range(n - 1):
        for j in range(n - i - 1):
            steps += 1
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                steps += 1
    return a, steps, round((time.perf_counter() - start) * 1000, 4)


def selection_sort(arr):
    a = list(arr)
    steps = 0
    n = len(a)
    start = time.perf_counter()
    for i in range(n - 1):
        min_idx = i
        for j in range(i + 1, n):
            steps += 1
            if a[j] < a[min_idx]:
                min_idx = j
        if min_idx != i:
            a[i], a[min_idx] = a[min_idx], a[i]
            steps += 1
    return a, steps, round((time.perf_counter() - start) * 1000, 4)


def insertion_sort(arr):
    a = list(arr)
    steps = 0
    n = len(a)
    start = time.perf_counter()
    for i in range(1, n):
        key = a[i]
        j = i - 1
        while j >= 0:
            steps += 1
            if a[j] > key:
                a[j + 1] = a[j]
                j -= 1
                steps += 1
            else:
                break
        a[j + 1] = key
    return a, steps, round((time.perf_counter() - start) * 1000, 4)


def merge_sort_instrumented(arr):
    steps = 0

    def merge(left, right):
        nonlocal steps
        result = []
        i, j = 0, 0
        while i < len(left) and j < len(right):
            steps += 1
            if left[i] < right[j]:
                result.append(left[i]); i += 1
            else:
                result.append(right[j]); j += 1
            steps += 1
        while i < len(left):
            result.append(left[i]); i += 1; steps += 1
        while j < len(right):
            result.append(right[j]); j += 1; steps += 1
        return result

    def recurse(array):
        if len(array) <= 1:
            return array
        mid = len(array) // 2
        return merge(recurse(array[:mid]), recurse(array[mid:]))

    start = time.perf_counter()
    sorted_arr = recurse(list(arr))
    return sorted_arr, steps, round((time.perf_counter() - start) * 1000, 4)


def quick_sort_instrumented(arr):
    steps = 0
    a = list(arr)

    def partition(low, high):
        nonlocal steps
        pivot = a[high]
        i = low - 1
        for j in range(low, high):
            steps += 1
            if a[j] < pivot:
                i += 1
                a[i], a[j] = a[j], a[i]
                steps += 1
        a[i + 1], a[high] = a[high], a[i + 1]
        steps += 1
        return i + 1

    def recurse(low, high):
        if low < high:
            pi = partition(low, high)
            recurse(low, pi - 1)
            recurse(pi + 1, high)

    start = time.perf_counter()
    if len(a) > 0:
        recurse(0, len(a) - 1)
    return a, steps, round((time.perf_counter() - start) * 1000, 4)


def heap_sort_instrumented(arr):
    a = list(arr)
    steps = 0
    n = len(a)

    def heapify(size, root):
        nonlocal steps
        largest = root
        left = 2 * root + 1
        right = 2 * root + 2
        if left < size:
            steps += 1
            if a[left] > a[largest]:
                largest = left
        if right < size:
            steps += 1
            if a[right] > a[largest]:
                largest = right
        if largest != root:
            a[root], a[largest] = a[largest], a[root]
            steps += 1
            heapify(size, largest)

    start = time.perf_counter()
    for i in range(n // 2 - 1, -1, -1):
        heapify(n, i)
    for i in range(n - 1, 0, -1):
        a[0], a[i] = a[i], a[0]
        steps += 1
        heapify(i, 0)
    return a, steps, round((time.perf_counter() - start) * 1000, 4)


def radix_sort_instrumented(arr):
    steps = 0
    a = list(arr)
    start = time.perf_counter()
    if not a:
        return a, steps, round((time.perf_counter() - start) * 1000, 4)

    min_val = min(a)
    offset = -min_val if min_val < 0 else 0
    shifted = [x + offset for x in a]
    max_val = max(shifted)
    exp = 1
    n = len(shifted)

    while max_val // exp > 0:
        output = [0] * n
        count = [0] * 10
        for i in range(n):
            idx = (shifted[i] // exp) % 10
            count[idx] += 1
            steps += 1
        for i in range(1, 10):
            count[i] += count[i - 1]
            steps += 1
        for i in range(n - 1, -1, -1):
            idx = (shifted[i] // exp) % 10
            output[count[idx] - 1] = shifted[i]
            count[idx] -= 1
            steps += 1
        shifted = output
        exp *= 10

    result = [x - offset for x in shifted]
    return result, steps, round((time.perf_counter() - start) * 1000, 4)


ALGORITHMS = {
    "bubble":    {"name": "Bubble Sort",    "func": bubble_sort,             "complexity": "O(n²)",         "desc": "Repeatedly swaps adjacent elements that are out of order."},
    "selection": {"name": "Selection Sort", "func": selection_sort,          "complexity": "O(n²)",         "desc": "Repeatedly selects the minimum element and places it in order."},
    "insertion": {"name": "Insertion Sort", "func": insertion_sort,          "complexity": "O(n²)",         "desc": "Builds the sorted array one element at a time by insertion."},
    "merge":     {"name": "Merge Sort",     "func": merge_sort_instrumented, "complexity": "O(n log n)",    "desc": "Divides the array, sorts halves recursively, and merges them."},
    "quick":     {"name": "Quick Sort",     "func": quick_sort_instrumented, "complexity": "O(n log n) avg","desc": "Partitions around a pivot and recursively sorts each side."},
    "heap":      {"name": "Heap Sort",      "func": heap_sort_instrumented,  "complexity": "O(n log n)",    "desc": "Builds a max-heap and repeatedly extracts the largest element."},
    "radix":     {"name": "Radix Sort",     "func": radix_sort_instrumented, "complexity": "O(nk)",         "desc": "Sorts numbers digit by digit, from least to most significant."},
}


@app.route('/')
def home():
    return render_template('index.html', algorithms=ALGORITHMS)


@app.route('/result/<algo_key>')
def result(algo_key):
    if algo_key not in ALGORITHMS:
        abort(404)
    algo = ALGORITHMS[algo_key]
    return render_template(
        'result.html',
        algo_key=algo_key,
        algo_name=algo["name"],
        algo_complexity=algo["complexity"],
        algo_desc=algo["desc"],
        algorithms=ALGORITHMS
    )


@app.route('/api/sort', methods=['POST'])
def handle_sort():
    data = request.get_json()
    if not data or 'array' not in data:
        return jsonify({'error': 'No data array provided'}), 400

    raw_array = data['array']
    algo_key = data.get('algorithm')

    if not isinstance(raw_array, list) or len(raw_array) == 0:
        return jsonify({'error': 'Array must be a non-empty list'}), 400
    if len(raw_array) > 2000:
        return jsonify({'error': 'Array too large (max 2000 elements)'}), 400

    if algo_key:
        if algo_key not in ALGORITHMS:
            return jsonify({'error': 'Unknown algorithm'}), 400
        sorted_arr, steps, duration = ALGORITHMS[algo_key]["func"](raw_array)
        return jsonify({
            'sortedPreview': sorted_arr,
            'result': {'steps': steps, 'time': duration}
        })

    results = {}
    sorted_preview = None
    for key, algo in ALGORITHMS.items():
        sorted_arr, steps, duration = algo["func"](raw_array)
        results[key] = {'steps': steps, 'time': duration}
        if sorted_preview is None:
            sorted_preview = sorted_arr

    return jsonify({'sortedPreview': sorted_preview, 'results': results})


if __name__ == '__main__':
    app.run(debug=True)