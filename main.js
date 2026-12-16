let car
var acc = 0.04
var max_speed = 6
var turn_velocity = 0.06
var height = 600
var width = 1200
var friction = 0.01
var wall_thickness = 20
let wall1 = {x:0,y:0,w:wall_thickness,h:height}
let wall2 = {x:wall_thickness,y:0,w:width-wall_thickness,h:wall_thickness}
let wall3 = {x:width-wall_thickness,y:0,w:wall_thickness,h:height}
let wall4 = {x:wall_thickness,y:height-wall_thickness,w:width-wall_thickness,h:wall_thickness}
let points = [{x:350,y:475},{x:200,y:425},{x:100,y:300},{x:200,y:175},{x:350,y:125},{x:450,y:100},{x:600,y:150},{x:850,y:125},{x:1000,y:175},{x:1100,y:300},{x:1000,y:425},{x:850,y:475},{x:750,y:520},{x:600,y:500}]
points.reverse()
let start_line = {x:345,y:455,w:10,h:40}
var race_start_time
let end
let closestDistance = Infinity
let on_grass = false
let cars = []
var car_population = 40
var max_laps = 10
let training = true
var gens = 0
var max_gens = 15
let ai_car
var wait = 2
let race_winner
let race_finished = false
var spf = 60
var spg = 600
var gen_steps = 0
let track_segments = []
var bad_generations = 0
var minimum_fitness = 750
var best_ever_fitness = -Infinity
var improvement_threshold = 100
var steering_help = 0.3
var good_fitness = 70000
function setup() {
    createCanvas(1200, 600)
    for (let x = 0;x<car_population;x++) {
        cars.push(new Car(null,false))
    }
    for (let x = 0;x < points.length;x++){
        let segment = makeSegment(points[x],points[(x + 1) % points.length])
        track_segments.push(segment)
    }
}



function draw() {
    if (!training && !race_finished){    
        background(40, 120, 40)      

        drawTrack(255,255,255,40)
        drawTrack(70,70,70,35)
        drawTrack(255,255,0,3)
        noStroke()

        drawStartLine()
        
        fill(0)
        rect(wall1.x,wall1.y,wall1.w,wall1.h)
        rect(wall2.x,wall2.y,wall2.w,wall2.h)
        rect(wall3.x,wall3.y,wall3.w,wall3.h)
        rect(wall4.x,wall4.y,wall4.w,wall4.h)

        drawTree(145,155,40,60)
        drawTree(195,315,40,60)


        moveAI(ai_car)
        movePlayer()
        updateCar(car)
        drawCar(ai_car,0,0,255)
        drawCar(car,255,0,0)
        let point = points[car.checkpoint % points.length]
        circle(point.x,point.y,16)

        document.getElementById("info").innerHTML = "Speed: "+ round(car.speed*400/max_speed) +"km/h      " +
                                                    "Laps:" + car.lap + "/" + max_laps + "     " +
                                                    "Best lap time: " + (car.best_lap_time).toFixed(1) + "      " +
                                                    "Time: " + ((millis()-race_start_time)/1000).toFixed(1) + "     " +
                                                    "Current Lap: " + ((millis() - car.current_lap_start) / 1000).toFixed(1) +"     " +
                                                    "AI Laps: "+ai_car.lap + "/" + max_laps

        if ((ai_car.lap >= max_laps || car.lap >= max_laps) && !race_finishedd) {
            if (ai_car.lap >= max_laps && car.lap >= max_laps) {
                race_winner = "DRAW!"
            } else if (ai_car.lap >= max_laps && car.lap < max_laps) {
                race_winner = "AI WINS!"
            } else {
                race_winner = "PLAYER WINS!"
            }
            race_finished = true
        }
                                                         
         
    }else if (training && !race_finished){
        background(0);

        for (let x = 0; x < spf; x++) {
            for (let y = 0; y < cars.length; y++) {
                if (!cars[y].end) {
                    moveAI(cars[y])
                }
            }
            gen_steps++
            if (gen_steps >= spg) {
                nextGen()
                gen_steps = 0
                if (!training) break
            }
        }
        let best = getBestCar()
        fill(255)
        text("Best Fitness: " + best.fitness.toFixed(0), 20, 40)
        text("Generation: " + gens, 20, 20)    
    }
    if (race_finished) {
        background(0)
        fill(255)
        textSize(40)
        textAlign(CENTER)
        text(race_winner, width / 2, height / 2)
    }
}



function Car(brain,brain_exist) {
    this.x = 330
    this.y = 480
    this.w = 20
    this.h = 10
    this.speed = 0
    this.direction = 0
    this.current_lap_start = millis()
    this.last_lap_time = 0
    this.end = false
    this.best_lap_time = Infinity
    this.checkpoint = 0
    this.on_start_line = false
    this.lap = 0
    this.oldX
    this.oldY
    this.fitness = 0
    this.crashes = 0
    this.hitWall = false
    if (brain_exist){
        this.brain = brain
    } else {
        this.brain = new NeuralNetwork(10,10,2)
    }
    this.previousDistance = Infinity
    this.stuckTimer = 0
    this.totalDistance = 0
    this.lastX = this.x
    this.lastY = this.y    
}


function checkCollision(car) {
    let collision = false
    let hw = car.w / 2
    let hh = car.h / 2
    let cos_d = Math.cos(car.direction)
    let sin_d = Math.sin(car.direction)
    let fr = {x:car.x + hw * cos_d - hh * sin_d,y:car.y + hw * sin_d + hh * cos_d}
    let fl = {x:car.x - hw * cos_d - hh * sin_d,y:car.y - hw * sin_d + hh * cos_d}
    let bl = {x:car.x - hw * cos_d + hh * sin_d,y:car.y - hw * sin_d - hh * cos_d}
    let br = {x:car.x + hw * cos_d + hh * sin_d,y:car.y + hw * sin_d - hh * cos_d}

    if (fr.x>wall3.x||fr.x<wall1.x+wall_thickness||fl.x>wall3.x||fl.x<wall1.x+wall_thickness||bl.x>wall3.x||bl.x<wall1.x+wall_thickness||br.x>wall3.x||br.x<wall1.x+wall_thickness){
        collision = true
    } 
    if (fr.y>wall4.y||fr.y<wall2.y+wall_thickness||fl.y>wall4.y||fl.y<wall2.y+wall_thickness||bl.y>wall4.y||bl.y<wall2.y+wall_thickness||br.y>wall4.y||br.y<wall2.y+wall_thickness){
        collision = true
    }
    return collision
}


function drawTrack(R,G,B,thickness){
    stroke(R,G,B)
    strokeWeight(thickness)
    noFill()
    beginShape()
    curveVertex(points[points.length-1].x,points[points.length-1].y)
    for(let x =0;x<points.length;x++){
        curveVertex(points[x].x,points[x].y)
    }
    curveVertex(points[0].x,points[0].y)
    curveVertex(points[1].x,points[1].y)
    endShape()
}


function drawStartLine() {
    let size = 5
    for(let row = 0; row < start_line.h/size; row++) {
        for(let col = 0; col < start_line.w/size; col++) {
            if((row + col) % 2 === 0) {
                fill(255);
            } else {
                fill(0);
            }
            rect(start_line.x + col * size,start_line.y + row * size,size,size)
        }
    }
}
function drawTree(x,y,w,h){
    fill(20,100,20)
    circle(x+5,y-15,w)
    fill(100,60,20)
    rect(x,y,w/4,h-w+5)
}


function checkAndUpdateLaps(car) {
    let line_x = start_line.x + start_line.w / 2
    if (!(car.oldX < line_x && car.x >= line_x)) {
        return
    }
    let t = (line_x - car.oldX) / (car.x - car.oldX)
    let crossing_y = car.oldY + t * (car.y - car.oldY)
    if (crossing_y >= start_line.y - 25 && crossing_y <= start_line.y + start_line.h + 25 && car.checkpoint >= points.length) {
        car.last_lap_time = (millis() - car.current_lap_start) / 1000
        car.best_lap_time = Math.min(car.best_lap_time,car.last_lap_time)
        car.current_lap_start = millis()
        car.lap++
        car.fitness += 50000
        car.checkpoint = 0
        car.previousDistance = Infinity
        if (car.lap >= max_laps) {
            car.end = true
        }
    }
}


function DistFromRoadSq(car) {
    let hw = car.w / 2
    let hh = car.h / 2
    let cos_d = Math.cos(car.direction)
    let sin_d = Math.sin(car.direction)

    let corners = [[car.x + hw * cos_d - hh * sin_d,car.y + hw * sin_d + hh * cos_d],
                    [car.x - hw * cos_d - hh * sin_d,car.y - hw * sin_d + hh * cos_d],
                    [car.x - hw * cos_d + hh * sin_d,car.y - hw * sin_d - hh * cos_d],
                    [car.x + hw * cos_d + hh * sin_d,car.y + hw * sin_d - hh * cos_d]]

    let smallest = Infinity
    let current = car.checkpoint % track_segments.length

    for (let c = 0; c < corners.length; c++) {
        for (let x=0;x<track_segments.length; x++) {
            let i = (current + x + track_segments.length) % track_segments.length
            let d = distanceToSegmentSq(corners[c][0],corners[c][1],track_segments[i])
            if (d < smallest) {
                smallest = d
            }
        }
    }
    return smallest
}


function distanceToSegmentSq(px, py, segment) {

    if (segment.lengthSquared == 0) {
        let dx = px - segment.x
        let dy = py - segment.y
        return dx * dx + dy * dy
    }
    let t = ((px - segment.x) * segment.dx +(py - segment.y) * segment.dy) / segment.lengthSquared

    t = constrain(t, 0, 1)
    let closestX = segment.x + t * segment.dx
    let closestY = segment.y + t * segment.dy
    let dx = px - closestX
    let dy = py - closestY

    return dx ** 2 + dy ** 2
}



function updateCar(car){
    car.oldX = car.x
    car.oldY = car.y
    car.x += Math.cos(car.direction) * car.speed
    car.y += Math.sin(car.direction) * car.speed
    if(checkCollision(car)){
        if(!car.hitWall){
            car.crashes++
        }
        car.hitWall = true

        car.x = car.oldX
        car.y = car.oldY
        car.speed *= -0.3
    } else {
        car.hitWall = false
    }
    checkAndUpdateLaps(car)
    if (car.checkpoint < points.length) {
        let target_point = points[car.checkpoint]
        if (dist(car.x, car.y, target_point.x, target_point.y) < 100) {
            car.checkpoint++
            car.fitness += 1000
            car.previousDistance = Infinity
        }
    }
    calculateFitness(car)
}


function drawCar(car,R,G,B){
    fill(R,G,B)
    push()
    translate(car.x,car.y)
    rotate(car.direction)
    rectMode(CENTER)
    rect(0,0,car.w,car.h)
    pop()
}



function movePlayer(){
    if (DistFromRoadSq(car)>400){
        on_grass = true
    } else {
        on_grass = false
    }
    if(!on_grass){
        if(car.speed > 0){
            car.speed -= friction
            if(car.speed < 0){
                car.speed = 0
            }
        }
        if(car.speed < 0){
            car.speed += friction
            if(car.speed > 0){
                car.speed = 0
            }
        }
    } else{
        if(car.speed > 0){
            car.speed -= friction*2
            if(car.speed < 0){
                car.speed = 0
            }
        }
        if(car.speed < 0){
            car.speed += friction*2
            if(car.speed > 0){
                car.speed = 0
            }
        }
    }

    if (keyIsDown(UP_ARROW) || keyIsDown(87)) {
        if(!on_grass){
            car.speed += acc
            if (car.speed > max_speed) {
                car.speed = max_speed
            }
        } else{
            car.speed += acc
            if (car.speed > max_speed*0.7) {
                car.speed = max_speed*0.7
            }
        }
    }      
    
    if (keyIsDown(DOWN_ARROW)||keyIsDown(83)){
        if (car.speed<0){
            car.speed -= acc
            if (car.speed<(-max_speed*0.3)){
                car.speed = -max_speed*0.3
            }
        } else{
            car.speed-=acc
        }
    }
    if(Math.abs(car.speed) > 0.1){
        if(keyIsDown(LEFT_ARROW)||keyIsDown(65)){
            car.direction -= turn_velocity * Math.abs(car.speed/max_speed)
        }
        if(keyIsDown(RIGHT_ARROW)||keyIsDown(68)){
            car.direction += turn_velocity * Math.abs(car.speed/max_speed)
        }
    }
}



function getRandomNum(min,max) {
    return Math.random()*(max-min) + min
}

function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min) + min)
}


class NeuralNetwork {
    constructor(inputs,hidden,output) {
        this.inputs = inputs
        this.hidden = hidden
        this.output = output
        this.weights = []
        this.biases = []
        this.hidden_biases = []
        this.hidden_weights = []
        for (let i = 0;i < this.hidden; i++) {
            let input_weight = []
            for (let x = 0;x < this.inputs; x++){
                input_weight.push(getRandomNum(-1,1))
            }
            this.weights.push(input_weight)
            this.biases.push(getRandomNum(-1,1))
        }
        for (let i = 0;i < this.output; i++) {
            let input_weight = []
            for (let x = 0;x < this.hidden; x++){
                input_weight.push(getRandomNum(-1,1))
            }
            this.hidden_weights.push(input_weight)
            this.hidden_biases.push(getRandomNum(-1,1))
        }
    }
    copy() {
        let clone = new NeuralNetwork(this.inputs,this.hidden,this.output)
        clone.weights = []
        clone.biases = []
        clone.hidden_weights= []
        clone.hidden_biases = []
        for (let x = 0;x<this.hidden;x++){
            let input_weight = []
            for (let y =0;y<this.inputs;y++) {
                input_weight.push(this.weights[x][y])
            }
            clone.weights.push(input_weight)
            clone.biases.push(this.biases[x])
        }
        for (let i = 0;i<this.output;i++){
            let input_weight = []
            for (let x = 0;x<this.hidden;x++) {
                input_weight.push(this.hidden_weights[i][x])
            }
            clone.hidden_weights.push(input_weight)
            clone.hidden_biases.push(this.hidden_biases[i])

        }
        return clone
    }
    think(info){
        let neuron_sums = []
        for (let i = 0;i < this.hidden; i++) {
            let sum = 0
            for (let x = 0;x < this.inputs; x++){
                sum += info[x]*this.weights[i][x]
            }
            sum += this.biases[i]
            neuron_sums.push(Math.tanh(sum))
        }
    
        let move = []
        for (let i = 0;i < this.output; i++) {
            let sum = 0
            for (let x = 0;x < this.hidden; x++){
                sum += neuron_sums[x]*this.hidden_weights[i][x]
            }
            sum += this.hidden_biases[i]
            move.push(Math.tanh(sum))
        }
        
        return move
    }
    mutate(rate) {
        let mutate_rate = 0.1
        let num = 0
        for(let x = 0;x < this.hidden;x++){
            for(let y = 0;y < this.inputs;y++){
                if (Math.random()<rate){
                    num = getRandomNum(-0.15,0.15)
                     if (Math.random() < 0.1) {
                        num = getRandomNum(-0.5, 0.5);
                    }
                    this.weights[x][y] += num
                }
            }
            if (Math.random()<rate){
                num = getRandomNum(-mutate_rate,mutate_rate)
                this.biases[x] += num
            }
            
        }  
        for(let x = 0;x < this.output;x++){
            for(let y = 0;y < this.hidden;y++){
                if (Math.random()<rate){
                    num = getRandomNum(-0.1,0.1)
                    this.hidden_weights[x][y] += num
                }
            }
            if (Math.random()<rate){
                num = getRandomNum(-mutate_rate,mutate_rate)
                this.hidden_biases[x] += num
            }
            
        }
    }    
}


function calculateFitness(car) {
    let target = points[car.checkpoint % points.length]
    let d = dist(car.x, car.y, target.x, target.y)
    if (car.previousDistance !== Infinity) {
        car.fitness += (car.previousDistance - d) * 5
    }
    car.previousDistance = d
    let movement = dist(car.x, car.y, car.lastX, car.lastY)
    if (movement < 0.5) {
        car.stuckTimer++
        car.fitness -= 2
    } else {
        car.stuckTimer = 0
    }
    if (car.stuckTimer > 90 && !car.end) {
        car.end = true
        car.fitness -= 5000
    }
    car.lastX = car.x
    car.lastY = car.y
    if (training){
        if (car.stuckTimer > 180 && !car.end) {
            car.end = true
            car.fitness -= 3000
        }
    }
}


function getBestCar(){
    let best = cars[0]
    for(let x = 0;x<cars.length;x++){
        if(cars[x].fitness > best.fitness){
            best = cars[x]
        }
    }
    return best
}


function nextGen() {
    cars.sort((a, b) => b.fitness - a.fitness)
    let best = cars[0]
    if (best.fitness > best_ever_fitness + improvement_threshold) {
        best_ever_fitness = best.fitness
        bad_generations = 0
    } else {
        bad_generations++
    }
    if (best.fitness < 70000) {
        createPopulation()
        gens++
        return
    }
    let new_guys = []
    new_guys.push(new Car(cars[0].brain.copy(), true))    
    let parent_pool = cars.slice(2, Math.max(car_population / 2))
    while (new_guys.length < car_population) {
        let parent = parent_pool[getRandomInt(0, parent_pool.length)]
        let brain = parent.brain.copy()
        brain.mutate(0.08)
        new_guys.push(new Car(brain, true))
    }
    gens++
    if (gens < max_gens && cars[0].fitness < good_fitness) {
        cars = new_guys
        document.getElementById("info2").innerHTML = "Loading " + round(100 * gens / max_gens) + "%"
    } else {
        ai_brain = cars[0].brain.copy()
        ai_car = new Car(ai_brain, true)
        ai_car.x = 280
        ai_car.y = 480
        ai_car.direction = 0
        car = new Car(null,false)
        training = false
        race_start_time = millis()
        car.current_lap_start = millis()
        document.getElementById("info2").innerHTML = ""
    }
}


function sensor(car, angle) {
    let angle1 = car.direction + radians(angle)
    let max_dist = 200
    let dx = Math.cos(angle1)
    let dy = Math.sin(angle1)

    for (let d = 0; d < max_dist; d += 15) {
        let x = car.x + dx * d
        let y = car.y + dy * d
        if (distanceToTrackSq(x, y,car) > 450) {
            return d / max_dist
        }
    }
    return 1
}
function getInputs(car){
    let target =points[car.checkpoint % points.length]
    let relative_angle = Math.atan2(target.y-car.y,target.x-car.x) - car.direction
    return [sensor(car,-90),sensor(car,-60),sensor(car,-30),sensor(car,0),sensor(car,30),sensor(car,60),sensor(car,90),car.speed/max_speed,Math.sin(relative_angle),Math.cos(relative_angle)]
}


function distanceToTrackSq(x, y, car) {
    let smallest = Infinity
    let current = car.checkpoint % track_segments.length

    for (let offset = -2; offset <= 2; offset++) {
        let i = (current + offset + track_segments.length) % track_segments.length
        let d = distanceToSegmentSq(x, y, track_segments[i])
        if (d < smallest) {
            smallest = d
        }
    }
    return smallest
}


function moveAI(car){
    let outputs = car.brain.think(getInputs(car))
    if (Math.abs(car.speed) < 0.15) {
        outputs[0] = Math.max(outputs[0], 0.5)
    }
    let t_checkpoint = points[car.checkpoint % points.length]
    let angle = (Math.atan2(t_checkpoint.y - car.y, t_checkpoint.x - car.x)) -car.direction 
    while (angle > Math.PI) {
        angle -= Math.PI * 2
    }

    while (angle < -Math.PI) {
        angle += Math.PI * 2
    }
    let steering = constrain(constrain(angle*1.8,-1,1)*steering_help +outputs[1] * (1-steering_help),-1,1)
    if(DistFromRoadSq(car)>400){
        car.fitness -= 100
        if(car.speed > 0){
            car.speed -= friction*2
            if(car.speed < 0){
                car.speed = 0
            }
        }
        if(car.speed < 0){
            car.speed += friction*2
            if(car.speed > 0){
                car.speed = 0
            }
        }
        if (outputs[0]>0){
            car.speed += acc 
            if (car.speed > max_speed*0.7) {
                car.speed = max_speed*0.7
            }
        } else if (outputs[0]<0){
            if (car.speed<0){
                car.speed -= acc
                if (car.speed<(-max_speed*0.3)){
                    car.speed = -max_speed*0.3
                }
            } else{
                car.speed-=acc
            }
        }

    } else {
        if(car.speed > 0){
            car.speed -= friction
            if(car.speed < 0){
                car.speed = 0
            }
        }
        if(car.speed < 0){
            car.speed += friction
            if(car.speed > 0){
                car.speed = 0
            }
        }
        if (outputs[0]>0){
            car.speed += acc
            if (car.speed > max_speed) {
                car.speed = max_speed
            }
        } else if (outputs[0]<0){
            if (car.speed<0){
                car.speed -= acc
                if (car.speed<(-max_speed*0.3)){
                    car.speed = -max_speed*0.3
                }
            } else{
                car.speed-=acc
            }
        }
    }
   
    if(Math.abs(car.speed) > 0.1){        
        car.direction += steering
    }
    if (car.stuckTimer > 60) {
        car.speed = 0
        car.direction += random(-0.5, 0.5)
        car.stuckTimer = 0
        car.fitness -= 100
    }
    updateCar(car)
}
function makeSegment(p1, p2) {
    let dx = p2.x - p1.x
    let dy = p2.y - p1.y

    return {x: p1.x,y: p1.y,dx: dx,dy: dy, lengthSquared: dx * dx + dy * dy}
}
function createPopulation(){
    cars = []
    for (let x = 0;x<car_population;x++) {
        cars.push(new Car(null,false))
    }
    gen_steps = 0
    bad_generations = 0
}