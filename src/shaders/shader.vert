#version 300 es

#define B_SPLINES 0u
#define CATMULL_ROM 1u
#define BEZIER 2u
#define MAX_CONTROL_POINTS 256

in uint index;

uniform uint u_segs;

uniform vec2 u_controlPoints[MAX_CONTROL_POINTS];

uniform float u_size;

uniform uint u_currentEquation;


// B-Splines functions
float b0_BSplines(float t) {
    return (-pow(t, 3.0) + 3.0 * (pow(t, 2.0)) - 3.0 * t + 1.0) / 6.0;
}

float b1_BSplines(float t) {
    return (3.0 * pow(t, 3.0) - 6.0 * pow(t, 2.0) + 4.0) / 6.0;
}

float b2_BSplines(float t) {
    return (-3.0 * pow(t, 3.0) + 3.0 * pow(t, 2.0) + 3.0 * t + 1.0) / 6.0;
}

float b3_BSplines(float t) {
    return pow(t, 3.0) / 6.0;
}

vec2 c_BSplines(float t, uint troco) {
    float x = b0_BSplines(t) * u_controlPoints[troco][0] + b1_BSplines(t) * u_controlPoints[troco + 1u][0] + 
              b2_BSplines(t) * u_controlPoints[troco + 2u][0] + b3_BSplines(t) * u_controlPoints[troco + 3u][0];
    float y = b0_BSplines(t) * u_controlPoints[troco][1] + b1_BSplines(t) * u_controlPoints[troco + 1u][1] + 
              b2_BSplines(t) * u_controlPoints[troco + 2u][1] + b3_BSplines(t) * u_controlPoints[troco + 3u][1];
    return vec2(x, y);
}

void main_BSplines() {
    float t = float(index % u_segs) / float(u_segs);
    uint troco = index / u_segs;
    vec2 tmp = c_BSplines(t, troco);
    gl_Position = vec4(tmp[0], tmp[1], 0.0f, 1.0f);
    gl_PointSize = u_size;
}

// Catmull-Rom functions
float b0_CatmullRom(float t) {
    return (-pow(t, 3.0) + 2.0 * pow(t, 2.0) - t) / 2.0;
}

float b1_CatmullRom(float t) {
    return (3.0 * pow(t, 3.0) - 5.0 * pow(t, 2.0) + 2.0) / 2.0;
}

float b2_CatmullRom(float t) {
    return (-3.0 * pow(t, 3.0) + 4.0 * pow(t, 2.0) + t) / 2.0;
}

float b3_CatmullRom(float t) {
    return (pow(t, 3.0) - pow(t, 2.0)) / 2.0;
}

vec2 c_CatmullRom(float t, uint troco) {
    float x = b0_CatmullRom(t) * u_controlPoints[troco][0] + b1_CatmullRom(t) * u_controlPoints[troco + 1u][0] + 
              b2_CatmullRom(t) * u_controlPoints[troco + 2u][0] + b3_CatmullRom(t) * u_controlPoints[troco + 3u][0];
    float y = b0_CatmullRom(t) * u_controlPoints[troco][1] + b1_CatmullRom(t) * u_controlPoints[troco + 1u][1] + 
              b2_CatmullRom(t) * u_controlPoints[troco + 2u][1] + b3_CatmullRom(t) * u_controlPoints[troco + 3u][1];
    return vec2(x, y);
}

void main_CatmullRom() {
    float t = float(index % u_segs) / float(u_segs);
    uint troco = index / u_segs;
    vec2 tmp = c_CatmullRom(t, troco);
    gl_Position = vec4(tmp[0], tmp[1], 0.0f, 1.0f);
    gl_PointSize = u_size;
}

// Bézier functions
float b0_Bezier(float t) {
    return -pow(t, 3.0) + 3.0 * pow(t, 2.0) - 3.0 * t + 1.0;
}

float b1_Bezier(float t) {
    return 3.0 * pow(t, 3.0) - 6.0 * pow(t, 2.0) + 3.0 * t;
}

float b2_Bezier(float t) {
    return -3.0 * pow(t, 3.0) + 3.0 * pow(t, 2.0);
}

float b3_Bezier(float t) {
    return pow(t, 3.0);
}

vec2 c_Bezier(float t, uint troco) {
    uint offset = troco * 3u;
    float x = b0_Bezier(t) * u_controlPoints[offset][0] + b1_Bezier(t) * u_controlPoints[offset + 1u][0] + 
              b2_Bezier(t) * u_controlPoints[offset + 2u][0] + b3_Bezier(t) * u_controlPoints[offset + 3u][0];
    float y = b0_Bezier(t) * u_controlPoints[offset][1] + b1_Bezier(t) * u_controlPoints[offset + 1u][1] + 
              b2_Bezier(t) * u_controlPoints[offset + 2u][1] + b3_Bezier(t) * u_controlPoints[offset + 3u][1];
    return vec2(x, y);
}

void main_Bezier() {
    float t = float(index % u_segs) / float(u_segs);
    uint troco = index / u_segs;
    vec2 tmp = c_Bezier(t, troco);
    gl_Position = vec4(tmp[0], tmp[1], 0.0f, 1.0f);
    gl_PointSize = u_size;
}

// Main program
void main() {
    switch (u_currentEquation){
        case B_SPLINES:
            main_BSplines();
            break;
        case CATMULL_ROM:
            main_CatmullRom();
            break;
        case BEZIER:
            main_Bezier();
            break;
    }
}