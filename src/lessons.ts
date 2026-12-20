import type { HeapBlock, Lesson, MemoryState, StackSlot, Step } from './types';

const scalar = (name: string, value: string, type = 'i32', status?: StackSlot['status']): StackSlot => ({ id: name, name, type, value, status });
const string = (name: string, text = 'hello', target = 'A', status?: StackSlot['status']): StackSlot => ({
  id: name, name, type: 'String', status, pointsTo: status === 'moved' || status === 'inactive' ? undefined : target,
  fields: [{ label: 'ptr', value: `heap ${target}` }, { label: 'len', value: `${text.length}` }, { label: 'cap', value: `≥ ${text.length}` }],
});
const heap = (owner: string, value = 'hello', id = 'A', freed = false): HeapBlock => ({ id, value, owner, freed });
const reference = (name: string, target: string, mutable = false): StackSlot => ({ id: name, name, type: mutable ? '&mut String' : '&String', value: `&${mutable ? 'mut ' : ''}${target}`, pointsTo: target, status: mutable ? 'mut' : 'borrowed' });
const memory = (stack: StackSlot[], heaps: HeapBlock[], note: string, frame = 'main()'): MemoryState => ({ stack, heap: heaps, note, frame });
const step = (label: string, line: number, title: string, explanation: string, takeaway: string, state: MemoryState): Step => ({ label, line, title, explanation, takeaway, memory: state });
const ownershipResource = { title: 'Go deeper in the Rust Book', href: 'https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html' };

export const chapters = [
  { id: 'memory', number: '01', title: 'A place for every value', description: 'Stack, heap, and the end of a scope' },
  { id: 'ownership', number: '02', title: 'Who gets to use it?', description: 'Bindings, moves, copies, and borrows' },
] as const;

export const lessons: Lesson[] = [
  {
    id: 'stack-and-heap', chapter: 'memory', title: 'Stack & heap',
    subtitle: 'One String. Two places in memory. Let’s see why.',
    problem: 'Your program needs a place to keep its values. A number has a fixed size, but text can grow. How do you leave room for something when you do not yet know how big it will become?',
    principle: 'A fixed-size handle can point to a separately allocated buffer. That is how a local String connects the stack and the heap.',
    trigger: 'Reach for String when you need owned, growable UTF-8 text. A local i32 can be stored directly; a Box can put even a fixed-size value on the heap.',
    distinction: 'Stack vs. heap describes storage. Owned vs. borrowed describes access and responsibility. They are related ideas, but the location of a value does not decide whether its type is Copy.',
    resource: ownershipResource,
    scenarios: [
      {
        id: 'string', title: 'A String in memory',
        code: 'fn main() {\n    let count: i32 = 42;\n    let message = String::from("hello");\n    println!("{count}: {message}");\n}',
        result: { kind: 'output', text: '42: hello' },
        steps: [
          step('A number', 2, 'A small value, right here.', 'count is an i32: four bytes of integer data. In our conceptual main() frame, the value fits directly in its local slot. There is no separate heap allocation for this number.', 'Known-size values can live directly in a stack frame.', memory([scalar('count', '42')], [], 'count stores its value directly.')),
          step('Allocate', 3, 'The text needs its own space.', 'String::from creates an owned buffer containing the UTF-8 bytes of hello. The local String is a handle to that buffer, not five characters squeezed into the variable slot.', 'The String handle and its character data are separate.', memory([scalar('count', '42'), string('message')], [heap('message')], 'One allocation. message owns it.')),
          step('Follow the pointer', 3, 'Three pieces of bookkeeping.', 'The handle tracks a pointer to the buffer, the length in bytes, and the buffer’s capacity. The length is 5. Capacity is at least 5; it tells you how much room the buffer has before it needs to grow.', 'Length is used space. Capacity is available space.', memory([scalar('count', '42'), string('message')], [heap('message')], 'ptr connects the handle to the bytes; len and cap describe the buffer.')),
          step('Read', 4, 'Follow the handle. Read the text.', 'println! reads count directly and follows message to its text. Formatting borrows message; printing it does not transfer ownership. The prepared output below is what this complete example prints.', 'Reading a String does not require copying its heap buffer.', memory([scalar('count', '42'), string('message')], [heap('message')], 'The owner stays message while println! borrows it.')),
        ],
      },
      {
        id: 'scalar', title: 'Just a number',
        code: 'fn main() {\n    let x: i32 = 5;\n    let y = x;\n    println!("{x} {y}");\n}',
        result: { kind: 'output', text: '5 5' },
        steps: [
          step('Store', 2, 'No heap needed.', 'The integer 5 fits directly in x. The empty heap is intentional: declaring a local variable does not automatically allocate a heap object.', 'A local integer does not need an allocator.', memory([scalar('x', '5')], [], 'x holds the integer itself.')),
          step('Copy', 3, 'Another slot. Another 5.', 'i32 implements Copy. Assigning x to y copies the integer bits into a second local value. Both names remain usable.', 'Copy duplicates the value, not ownership of one buffer.', memory([scalar('x', '5'), scalar('y', '5')], [], 'Two independent integer values.')),
          step('Read both', 4, 'Both names still work.', 'There is no shared heap allocation to clean up, and i32 is Copy. That is why printing both values works. We will contrast this with a move in chapter two.', 'The type decides whether assignment copies or moves.', memory([scalar('x', '5'), scalar('y', '5')], [], 'Both bindings are valid.')),
        ],
      },
      {
        id: 'box', title: 'Box a number',
        code: 'fn main() {\n    let number = Box::new(42);\n    println!("{}", *number);\n}',
        result: { kind: 'output', text: '42' },
        steps: [
          step('Allocate', 2, 'Even a number can live on the heap.', 'Box::new allocates space for 42 and returns an owning pointer. The local number is a Box<i32> handle. A fixed-size value is allowed on the heap; it simply does not require it.', 'Heap allocation is a choice, even for a fixed-size value.', memory([{ id: 'number', name: 'number', type: 'Box<i32>', value: 'heap A', pointsTo: 'A' }], [heap('number', '42')], 'Box owns the allocation containing 42.')),
          step('Dereference', 3, 'Read through the Box.', '*number follows the Box to the i32 inside. Formatting prints that integer. At the end of main, the Box releases its allocation.', 'A Box is an owner, not just a borrowed address.', memory([{ id: 'number', name: 'number', type: 'Box<i32>', value: 'heap A', pointsTo: 'A' }], [heap('number', '42')], '*number accesses the heap value.')),
        ],
      },
    ],
    questions: [
      { prompt: 'For a local String, where are the characters stored in our model?', options: ['Inside the local String handle', 'In a heap buffer reached through the handle', 'In the capacity field'], answer: 1, explanation: 'The handle tracks the pointer, byte length, and capacity. The UTF-8 character bytes live in the owned heap buffer.', feedback: ["The local String handle stores bookkeeping. Its character bytes are in a separate heap buffer.", "The handle points to the owned heap buffer containing the UTF-8 bytes.", "Capacity is a count of available bytes, not storage for the characters themselves."] },
      { prompt: 'A value has a fixed size. Must it live on the stack?', options: ['Yes, fixed size means stack', 'No. Box::new(42) can put an i32 on the heap', 'Only if the binding is immutable'], answer: 1, explanation: 'Fixed size makes direct stack storage possible. It does not forbid heap storage. Box is an explicit example; mutability is a different question.', feedback: ["A fixed size permits direct stack storage, but does not require it. Box can allocate that same value on the heap.", "Box::new(42) owns a heap allocation containing the i32, even though i32 has a fixed size.", "Mutability controls whether a binding may change. It does not choose its storage location."] },
    ],
  },
  {
    id: 'scope-and-cleanup', chapter: 'memory', title: 'Scope & cleanup',
    subtitle: 'Someone has to clean up. Rust makes the responsibility explicit.',
    problem: 'Heap memory does not disappear just because a function stops looking at it. Forget to release it and you leak memory. Release it twice and you have a memory safety bug. Who should do the cleanup?',
    principle: 'The current owner is responsible for dropping a value when it leaves scope. For String, dropping releases its heap buffer.',
    trigger: 'Think about scope whenever a value owns a resource: text, a file handle, or a lock guard. Moving the value transfers the responsibility too.',
    distinction: 'A borrow can end at its last use. An owned local with a destructor normally drops at the end of its scope unless it is moved or explicitly dropped earlier. Last use and drop are not the same event.',
    resource: ownershipResource,
    scenarios: [
      {
        id: 'block', title: 'An inner scope',
        code: 'fn main() {\n    let count = 42;\n    {\n        let message = String::from("hello");\n        println!("{message}");\n    }\n    println!("{count}");\n}',
        result: { kind: 'output', text: 'hello\n42' },
        steps: [
          step('Outer scope', 2, 'count belongs to the outer scope.', 'main creates count. Its scope continues after the inner block, so it will still be available when that block finishes.', 'Braces establish where a binding is usable.', memory([scalar('count', '42')], [], 'The outer binding stays in main().')),
          step('Inner owner', 4, 'A shorter-lived owner.', 'The inner block creates message and its buffer. The block can read the text, but the binding will not be usable outside these braces.', 'A local owner is tied to its scope.', memory([scalar('count', '42'), string('message')], [heap('message')], 'message is owned inside the inner block.')),
          step('Print', 5, 'Printing is not cleanup.', 'println! borrows the String to print hello. This is its last read, but the owned String remains until the block ends.', 'Last use of an owner is not automatically its drop point.', memory([scalar('count', '42'), string('message')], [heap('message')], 'The String is still owned by message.')),
          step('Drop', 6, 'The scope ends. The buffer is released.', 'At the closing brace, message is dropped. Its destructor releases the heap buffer. The faded allocation is a historical marker in the diagram; it is no longer valid memory to access.', 'When the owner goes away, its resource is cleaned up.', memory([scalar('count', '42'), string('message', 'hello', 'A', 'inactive')], [heap('message', 'hello', 'A', true)], 'message has been dropped; count remains usable.')),
          step('Continue', 7, 'The outer scope keeps going.', 'count is still in scope, so the final println! prints 42. No garbage collector needed to discover that message was no longer reachable.', 'Scope gives cleanup a predictable point.', memory([scalar('count', '42')], [], 'The inner allocation is gone.')),
        ],
      },
      {
        id: 'early-drop', title: 'Drop it earlier',
        code: 'fn main() {\n    let message = String::from("hello");\n    println!("{message}");\n    drop(message);\n    println!("buffer released");\n}',
        result: { kind: 'output', text: 'hello\nbuffer released' },
        steps: [
          step('Own', 2, 'Start with an owner.', 'message owns the heap buffer. If we did nothing else, it would drop at the end of main.', 'Ownership includes cleanup responsibility.', memory([string('message')], [heap('message')], 'message owns heap A.')),
          step('Read', 3, 'Use the text first.', 'Formatting borrows message. The owner remains valid after this read.', 'A read does not consume this String.', memory([string('message')], [heap('message')], 'The buffer is still allocated.')),
          step('Drop', 4, 'Move the value into drop.', 'std::mem::drop takes its argument by value. Passing message moves the String into drop, which then lets it go out of scope. Its buffer is released here, before main finishes.', 'drop(message) consumes the owner; message cannot be used again.', memory([string('message', 'hello', 'A', 'inactive')], [heap('message', 'hello', 'A', true)], 'The allocation is released exactly once.')),
          step('Continue', 5, 'Keep going without the String.', 'The final println! uses a separate string literal. It does not touch message, so the program continues safely after the explicit drop.', 'Explicit drop can release a resource before its enclosing scope ends.', memory([], [], 'The owned buffer has already been released.')),
        ],
      },
    ],
    questions: [
      { prompt: 'When is the String in the inner block dropped?', code: '{\n    let s = String::from("hello");\n    println!("{s}");\n}', options: ['Immediately after its last read', 'At the closing brace of its scope', 'When the garbage collector next runs'], answer: 1, explanation: 'The String has not been moved or explicitly dropped. Its destructor runs when its owner leaves scope. Rust does not need a tracing garbage collector for this.', feedback: ["Last use can end a borrow, but it does not normally drop this owned String early.", "The owner leaves this block at the closing brace, so its String destructor releases the buffer there.", "This cleanup follows ownership and scope. It does not wait for a tracing garbage collector."] },
      { prompt: 'Can you read message after drop(message)?', options: ['Yes, if its original scope has not ended', 'Yes, if the memory has not been overwritten', 'No. drop takes ownership of the String'], answer: 2, explanation: 'drop takes its argument by value. For a non-Copy type such as String, that moves it. The original binding is no longer usable, regardless of its old memory contents.', feedback: ["The name is still within its lexical scope, but its String has been moved into drop and is no longer usable.", "Old bytes remaining in memory do not make a moved value valid. Rust rejects the use before execution.", "drop takes String by value, consuming it and releasing its buffer. The original binding cannot be read again."] },
    ],
  },
  {
    id: 'bindings-and-mutability', chapter: 'ownership', title: 'Bindings & mutability',
    subtitle: 'A name, a value, and permission to change it.',
    problem: 'You read a value, walk through a few lines of code, and discover it changed under your feet. What if a binding promised to stay unchanged unless you explicitly asked otherwise?',
    principle: 'let creates an immutable binding by default. mut opts into mutation. A new let can instead introduce a new binding with the same name.',
    trigger: 'Use mut when the same binding needs an update. Use shadowing for a new stage of a value, especially when its type changes.',
    distinction: 'Assignment updates an existing mutable binding and preserves its type. Shadowing introduces a new binding and can change the type. Immutable bindings are not a blanket guarantee of deep immutability; interior mutability is a later topic.',
    resource: { title: 'Variables & mutability in the Rust Book', href: 'https://doc.rust-lang.org/book/ch03-01-variables-and-mutability.html' },
    scenarios: [
      {
        id: 'immutable', title: 'Try to reassign',
        code: 'fn main() {\n    let x = 5;\n    x = 6;\n    println!("{x}");\n}',
        result: { kind: 'error', code: 'E0384', line: 3, text: 'cannot assign twice to immutable variable `x`', help: 'Use let mut x = 5; to opt into reassignment.' },
        steps: [
          step('Bind', 2, 'A promise to keep the binding unchanged.', 'let x = 5 creates an immutable binding. This diagram is a model of the compiler’s reasoning: the full program will not execute because a later assignment is invalid.', 'Immutable is the default; mut is a deliberate choice.', memory([scalar('x', '5')], [], 'Compiler model: x is immutable.')),
          step('Reject', 3, 'The next assignment breaks that promise.', 'x = 6 tries to change the existing binding. The compiler reports E0384. No runtime output is produced; Rust rejects the complete program before it starts.', 'A compiler error is not a runtime event.', memory([scalar('x', '5')], [], 'Rejected assignment: x never becomes 6.')),
        ],
      },
      {
        id: 'mutable', title: 'Opt in with mut',
        code: 'fn main() {\n    let mut x = 5;\n    x = 6;\n    println!("{x}");\n}',
        result: { kind: 'output', text: '6' },
        steps: [
          step('Opt in', 2, 'Make change part of the plan.', 'mut tells the compiler that this binding may be reassigned. It does not change where the integer is stored or allocate anything on the heap.', 'Mutability is permission, not a storage location.', memory([scalar('x', '5', 'i32', 'mut')], [], 'x is allowed to change.')),
          step('Assign', 3, 'Update the same binding.', 'x = 6 replaces the integer value. The binding is still x and its type is still i32. Assignment does not introduce a new variable.', 'Assignment changes a value, not its type.', memory([scalar('x', '6', 'i32', 'mut')], [], 'The same binding now holds 6.')),
          step('Read', 4, 'Print the current value.', 'println! observes x after the assignment. The prepared result is 6.', 'mut enables the update; normal reads still work.', memory([scalar('x', '6', 'i32', 'mut')], [], 'No heap allocation was needed.')),
        ],
      },
      {
        id: 'shadowing', title: 'A new binding',
        code: 'fn main() {\n    let spaces = "   ";\n    let spaces = spaces.len();\n    println!("{spaces}");\n}',
        result: { kind: 'output', text: '3' },
        steps: [
          step('Text', 2, 'Start with a string slice.', 'The first spaces is an &str referring to a string literal in the program’s static data, outside the heap region shown here. It is not an owned String allocation.', 'A string literal and a String are different types.', memory([scalar('spaces', '"   " · static text', '&str')], [], 'This string literal is in static data, not the heap.')),
          step('Shadow', 3, 'Same name. New binding. New type.', 'The right-hand side reads the old spaces and gets its byte length. The new let introduces another binding named spaces, now a usize. It shadows the earlier name.', 'A new let can change the type without mut.', memory([scalar('spaces', '3', 'usize')], [], 'The visible spaces now refers to a usize.')),
          step('Read', 4, 'Use the transformed value.', 'The visible binding holds 3. Shadowing lets a name follow a transformation without permitting reassignment of either binding.', 'Shadowing is a new binding, not assignment.', memory([scalar('spaces', '3', 'usize')], [], 'The old name is hidden by the new binding.')),
        ],
      },
    ],
    questions: [
      { prompt: 'Which change lets the assignment compile?', code: 'let x = 5;\nx = 6;', options: ['Add mut to the first binding', 'Move x to the heap', 'Use &x when assigning'], answer: 0, explanation: 'let mut x = 5 opts into reassignment. Heap storage and borrowing do not change the mutability of this binding.', feedback: ["mut explicitly permits updating the existing binding, so x = 6 is allowed.", "Moving a value to the heap does not grant permission to reassign its binding.", "&x lends shared access to the value. It does not make the original binding mutable."] },
      { prompt: 'Why can spaces change from &str to usize here?', code: 'let spaces = "   ";\nlet spaces = spaces.len();', options: ['Rust implicitly converts the original variable', 'let introduces a new binding that shadows the old one', 'All immutable bindings can change type'], answer: 1, explanation: 'The second let is a fresh binding. Its initializer reads the old spaces; then its new name shadows the earlier binding.', feedback: ["The original binding is not converted or updated. The second let creates another binding.", "The initializer reads the old spaces, then a new usize binding shadows that name.", "An existing immutable binding cannot change type. A fresh let is what makes this example work."] },
    ],
  },
  {
    id: 'move-and-copy', chapter: 'ownership', title: 'Move vs. copy',
    subtitle: 'The same assignment. A different type. A different story.',
    problem: 'Imagine two String handles both believing they own the same heap buffer. When both leave scope, they would both try to release it. We need a rule that makes cleanup responsibility unambiguous.',
    principle: 'Assignment moves a non-Copy value. For a Copy type, assignment duplicates the value and leaves the source usable.',
    trigger: 'Move when the next owner should take responsibility. Borrow when another function only needs temporary access. Clone when you actually need a second independent owned value.',
    distinction: 'Move and Copy are properties of how a type is used, not tests for heap storage. A custom struct containing only an i32 still moves unless it implements Copy. clone() is an explicit operation whose cost depends on the type.',
    resource: ownershipResource,
    scenarios: [
      {
        id: 'move', title: 'Move a String',
        code: 'fn main() {\n    let a = String::from("hello");\n    let b = a;\n    println!("{a}");\n    println!("{b}");\n}',
        result: { kind: 'error', code: 'E0382', line: 4, text: 'borrow of moved value: `a`', help: 'Read through b, borrow a instead of moving it, or clone only if you need independent data.' },
        steps: [
          step('One owner', 2, 'a starts as the owner.', 'The String handle belongs to a, which owns heap A. We are tracing the ownership checks for a program that will be rejected before execution.', 'One owner is responsible for this String buffer.', memory([string('a')], [heap('a')], 'Compiler model: a owns heap A.')),
          step('Move', 3, 'Ownership changes. The text stays put.', 'let b = a moves the String value into b. It does not clone the buffer. a becomes unusable, and b is now responsible for eventually releasing that same allocation.', 'A move transfers ownership; it does not duplicate the buffer.', memory([string('a', 'hello', 'A', 'moved'), string('b')], [heap('b')], 'One buffer, now owned by b. a is moved.')),
          step('Reject', 4, 'The old name cannot read it.', 'println! tries to borrow a after the move. The compiler reports E0382 and rejects the entire program. Even the valid println! of b does not run in this failing example.', 'Use the new owner, or borrow before transferring ownership.', memory([string('a', 'hello', 'A', 'moved'), string('b')], [heap('b')], 'Rejected: use of a after ownership moved.')),
        ],
      },
      {
        id: 'copy', title: 'Copy an integer',
        code: 'fn main() {\n    let x = 5;\n    let y = x;\n    println!("{x} {y}");\n}',
        result: { kind: 'output', text: '5 5' },
        steps: [
          step('Bind', 2, 'Start with an integer.', 'x holds an i32. The Copy trait allows this type’s value to be implicitly duplicated when assigned or passed by value.', 'Copy is a trait implemented by the type.', memory([scalar('x', '5')], [], 'x is an i32, which implements Copy.')),
          step('Duplicate', 3, 'Two separate values.', 'let y = x duplicates the integer bits. x is not invalidated. This looks exactly like the String assignment, but the type gives it different semantics.', 'The syntax looks the same. The type decides.', memory([scalar('x', '5'), scalar('y', '5')], [], 'Both bindings remain usable.')),
          step('Read both', 4, 'No ownership conflict.', 'Both values can be formatted. Neither i32 owns a heap allocation that needs a destructor, so the implicit copy is safe.', 'Both x and y hold the number 5 independently.', memory([scalar('x', '5'), scalar('y', '5')], [], 'Output: 5 5.')),
        ],
      },
      {
        id: 'clone', title: 'Clone the buffer',
        code: 'fn main() {\n    let a = String::from("hello");\n    let b = a.clone();\n    println!("{a} {b}");\n}',
        result: { kind: 'output', text: 'hello hello' },
        steps: [
          step('Own', 2, 'One String to begin with.', 'a owns heap A, which contains hello. We want another independent String without invalidating a.', 'Independent ownership requires independent String buffers.', memory([string('a')], [heap('a')], 'a owns the original buffer.')),
          step('Clone', 3, 'Pay for a second buffer.', 'String::clone allocates another buffer and copies the bytes. b owns heap B. There is now real duplication of the text, unlike a move.', 'Cloning a String copies its text into a second allocation.', memory([string('a'), string('b', 'hello', 'B')], [heap('a'), heap('b', 'hello', 'B')], 'Two owners, each with a separate buffer.')),
          step('Read both', 4, 'Both can be used and dropped independently.', 'a and b are both valid. Each will release its own allocation when it leaves scope. Use this when you need independent owned data; use a borrow for temporary read access.', 'Clone solves a different need from borrowing.', memory([string('a'), string('b', 'hello', 'B')], [heap('a'), heap('b', 'hello', 'B')], 'Both strings print hello.')),
        ],
      },
      {
        id: 'function', title: 'Pass to a function',
        code: 'fn takes(text: String) {\n    println!("{text}");\n}\n\nfn main() {\n    let a = String::from("hello");\n    takes(a);\n    println!("{a}");\n}',
        result: { kind: 'error', code: 'E0382', line: 8, text: 'borrow of moved value: `a`', help: 'Change the function to borrow text (for example, text: &str) and pass &a.' },
        steps: [
          step('Own', 6, 'a owns the String.', 'The function signature takes a String by value. That choice means a call transfers ownership unless the argument type is Copy.', 'A function signature tells you whether ownership is required.', memory([string('a')], [heap('a')], 'Compiler model before the call.')),
          step('Pass by value', 7, 'Arguments can move too.', 'takes(a) moves the String into the parameter text. In a valid version without the final line, takes would print it and drop it on return. Here the complete program fails to compile.', 'Moving is not limited to let assignments.', memory([string('a', 'hello', 'A', 'moved'), string('text')], [heap('text')], 'The receiving parameter would own the buffer.', 'main() / takes()')),
          step('Reject', 8, 'a is still moved after the call.', 'Returning from the function does not restore a. The final println! borrows a moved value. The whole example is rejected, so there is no actual output from takes either.', 'Borrow an argument if the caller should keep its String.', memory([string('a', 'hello', 'A', 'moved')], [], 'Rejected: a is used after being passed by value.')),
        ],
      },
    ],
    questions: [
      { prompt: 'A struct contains only an i32 but does not implement Copy. What happens on assignment?', options: ['It copies because it has no heap allocation', 'It moves because the type is not Copy', 'It needs mut before it can be assigned'], answer: 1, explanation: 'Copy is a trait, not a storage-location rule. A struct can live entirely on the stack and still move. Types that own resources often cannot be Copy, but heap storage is not the deciding test.', feedback: ["Having no heap allocation does not make a type Copy. This struct still moves without a Copy implementation.", "The type does not implement Copy, so assignment transfers its value and makes the source unusable.", "mut governs updates to a binding. Moving a value into a new binding does not require mut."] },
      { prompt: 'A function only needs to read your String. What should you reach for first?', options: ['Clone the String for every call', 'Move it, then try to use the original again', 'Pass a borrow such as &str'], answer: 2, explanation: 'Borrowing gives temporary access while the caller keeps ownership. Clone when you need independent owned data; move when the callee should consume or retain the value.', feedback: ["Cloning a String creates another owned buffer. A read-only call can borrow instead of copying the text.", "Passing this non-Copy value by value moves it, so the original binding cannot be used afterward.", "A shared borrow such as &str lets the function read while the caller retains ownership."] },
    ],
  },
  {
    id: 'borrowing', chapter: 'ownership', title: 'Borrowing',
    subtitle: 'Let someone use a value without handing it over.',
    problem: 'Moving a String into every function makes it awkward to use afterward. Cloning it for every read wastes work. We need temporary access while keeping one clear owner.',
    principle: 'A reference lends access without transferring ownership. For ordinary checked references, shared access and exclusive mutable access cannot overlap for the same value.',
    trigger: 'Use &T for shared reads. Use &mut T when a caller lends exclusive permission to change a value. Borrow for only as long as the reference is needed.',
    distinction: 'An immutable binding and a shared reference are different ideas. &mut is exclusive access, even if you are only reading through it. Also, the borrow often ends at its last use, before the enclosing scope ends.',
    resource: { title: 'References & borrowing in the Rust Book', href: 'https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html' },
    scenarios: [
      {
        id: 'shared', title: 'Shared access',
        code: 'fn main() {\n    let s = String::from("hello");\n    let r1 = &s;\n    let r2 = &s;\n    println!("{r1} {r2}");\n    println!("{s}");\n}',
        result: { kind: 'output', text: 'hello hello\nhello' },
        steps: [
          step('Own', 2, 's keeps the responsibility.', 's owns the buffer. We want other names to read the same String without becoming owners of it.', 'Lending access does not transfer cleanup responsibility.', memory([string('s')], [heap('s')], 'The only owner is s.')),
          step('First borrow', 3, 'r1 points to the String handle.', 'r1 has type &String. It references s, whose handle in turn points to the heap buffer. r1 does not own the String or its allocation.', 'A reference to a String refers to its handle, not a cloned buffer.', memory([string('s'), reference('r1', 's')], [heap('s')], 'The blue connector is a borrow, not ownership.')),
          step('Another reader', 4, 'Shared reads can coexist.', 'r2 is another shared reference to s. Both can read while neither has ordinary mutation access to that same String.', 'Multiple shared borrows are allowed.', memory([string('s'), reference('r1', 's'), reference('r2', 's')], [heap('s')], 'One owner. Two readers. One buffer.')),
          step('Last borrow use', 5, 'Read through both references.', 'This println! is the last use of r1 and r2. The borrows need not continue to the closing brace; the compiler can see that those references are not used again.', 'A borrow can end at its last use.', memory([string('s'), reference('r1', 's'), reference('r2', 's')], [heap('s')], 'Both references are read here for the final time.')),
          step('Owner remains', 6, 's is still yours.', 'No move happened. The original owner can print the String and will later drop it. No heap clone was necessary for any of these reads.', 'Borrowing preserves the owner.', memory([string('s')], [heap('s')], 'The owner is valid after the borrows finish.')),
        ],
      },
      {
        id: 'exclusive', title: 'Exclusive access',
        code: 'fn main() {\n    let mut s = String::from("hello");\n    let r = &mut s;\n    r.push_str("!");\n    println!("{r}");\n    println!("{s}");\n}',
        result: { kind: 'output', text: 'hello!\nhello!' },
        steps: [
          step('Allow change', 2, 'The owner permits mutation.', 's is a mutable binding. That permits taking a mutable reference to the String, provided no conflicting borrow is active.', 'mut on the owner permits lending mutable access.', memory([string('s', 'hello', 'A', 'mut')], [heap('s')], 's owns a mutable String.')),
          step('Lend exclusively', 3, 'One path gets exclusive access.', 'r is an &mut String. While r is actively borrowed, other paths cannot access the same String in conflicting ways. s remains the owner.', '&mut lends exclusive access, not ownership.', memory([string('s', 'hello', 'A', 'mut'), reference('r', 's', true)], [heap('s')], 'r has exclusive access to s.')),
          step('Mutate', 4, 'Change the text through r.', 'push_str appends an exclamation mark. The length is now 6 bytes. The allocator may grow or relocate the buffer; our heap A label tracks the logical allocation, not a fixed physical address.', 'Mutation may change the buffer, which is why access is exclusive.', memory([string('s', 'hello!', 'A', 'mut'), reference('r', 's', true)], [heap('s', 'hello!')], 'The buffer contains hello!; its physical address is abstracted.')),
          step('Last use', 5, 'Finish with the mutable reference.', 'Formatting r prints hello!. This is the last use of the reference, so the exclusive borrow ends after this statement.', 'The borrow need not last until the end of main.', memory([string('s', 'hello!', 'A', 'mut'), reference('r', 's', true)], [heap('s', 'hello!')], 'r is used for the last time here.')),
          step('Use the owner', 6, 'The owner can read again.', 'Because r is no longer used, println! can now borrow s. Moving this read before the final use of r would create an overlap.', 'The last use determines whether the borrows overlap.', memory([string('s', 'hello!', 'A', 'mut')], [heap('s', 'hello!')], 's reads the changed String after the exclusive borrow ends.')),
        ],
      },
      {
        id: 'conflict', title: 'An overlapping borrow',
        code: 'fn main() {\n    let mut s = String::from("hello");\n    let reader = &s;\n    let writer = &mut s;\n    println!("{reader} {writer}");\n}',
        result: { kind: 'error', code: 'E0502', line: 4, text: 'cannot borrow `s` as mutable because it is also borrowed as immutable', help: 'Finish using reader before creating writer. Last use, rather than declaration order alone, decides whether these borrows overlap.' },
        steps: [
          step('Own', 2, 'A mutable owner is not enough.', 's is mutable, but the compiler still checks whether access paths overlap. mut does not disable the borrowing rules. The diagram models a program that will not execute.', 'Mutation permission does not override exclusivity.', memory([string('s', 'hello', 'A', 'mut')], [heap('s')], 'Compiler model: a mutable String owner.')),
          step('Shared read', 3, 'reader is needed again later.', 'reader borrows s immutably. Its use in the final println! means the shared borrow must stay valid across the next line.', 'A reference stays borrowed through its last use.', memory([string('s', 'hello', 'A', 'mut'), reference('reader', 's')], [heap('s')], 'reader must remain valid until line 5.')),
          step('Conflict', 4, 'Exclusive access would overlap.', 'writer asks for &mut s while reader still needs shared access. Rust reports E0502. It rejects the whole program before either reference can be used at runtime.', 'Many readers or one exclusive borrower; no overlapping conflict.', memory([string('s', 'hello', 'A', 'mut'), reference('reader', 's')], [heap('s')], 'writer is rejected; no mutable reference is created.')),
        ],
      },
    ],
    questions: [
      { prompt: 'Why does this program fail?', code: 'let reader = &s;\nlet writer = &mut s;\nprintln!("{reader} {writer}");', options: ['A String can never be borrowed mutably', 'reader is still needed while exclusive access is requested', 'Two names are not allowed to reference the same value'], answer: 1, explanation: 'reader is used after writer is requested, so the borrows overlap. Multiple shared references are fine; overlapping shared and exclusive access to the same value is the conflict.', feedback: ["String can be borrowed mutably when it is mutable and no conflicting borrow overlaps.", "reader is used after writer is requested, so shared access overlaps with the requested exclusive access.", "Multiple shared references may coexist. The problem here is mixing shared and exclusive access while they overlap."] },
      { prompt: 'How can a shared borrow be followed by a mutable borrow in the same scope?', options: ['Finish the last use of the shared reference before the mutable borrow', 'Add mut to the shared reference’s binding', 'Clone the reference to make it exclusive'], answer: 0, explanation: 'With non-lexical lifetimes, a borrow can end at its last use. Finishing the shared reference first lets the compiler see that the accesses do not overlap.', feedback: ["Finishing the shared reference before creating the mutable one lets the compiler see that the borrows do not overlap.", "Making the reference binding mutable does not change &String into &mut String or end the shared borrow.", "Copying a shared reference creates another shared reference. It does not grant exclusive access."] },
    ],
  },
];

export const getLesson = (id: string) => lessons.find((lesson) => lesson.id === id) ?? lessons[0];

export function getLessonNumber(id: string): string {
  const lesson = getLesson(id);
  const chapterIndex = chapters.findIndex((chapter) => chapter.id === lesson.chapter);
  const lessonIndex = lessons.filter((entry) => entry.chapter === lesson.chapter).findIndex((entry) => entry.id === lesson.id);
  return `${chapterIndex + 1}.${lessonIndex + 1}`;
}
