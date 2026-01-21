<script lang="ts" setup>
const props = defineProps({
    table: {
        default: () => [] as { title: string; value: any; tip: any; titleDesc?: string }[]
    },

    title: {
        default: () => ""
    }
});
</script>
<template>
    <h3>{{ props.title }}</h3>
    <table>
        <thead>
            <tr>
                <th>属性</th>
                <th>值</th>
            </tr>
        </thead>
        <tbody>
            <tr v-for="item in props.table" :key="item.title">
                <td :title="item.titleDesc">{{ item.title }}</td>
                <td :title="item.tip">{{ item.value }}</td>
            </tr>
        </tbody>
    </table>
</template>
<style lang="css" scoped>
table {
    width: 100%;
    margin-top: 10px;
    /* margin: 20px auto; */
    border-collapse: collapse;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    background-color: white;
}

th,
td {
    padding: 12px 16px;
    text-align: left;
    border-bottom: 1px solid #ddd;
}

th {
    background-color: #4caf50;
    color: white;
    font-weight: bold;
}

tr:hover {
    background-color: #f5f5f5;
}

tr:last-child td {
    border-bottom: none;
}
</style>
